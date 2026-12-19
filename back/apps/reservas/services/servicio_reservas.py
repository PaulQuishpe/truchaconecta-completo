"""Lógica de negocio de las reservas de alevines. No sabe de HTTP ni de SQL.

FLUJO
  1. RESERVAR: el criadero aparta alevines (>= mínimo, <= disponible). Nace "pendiente".
  2. Mientras está pendiente puede CAMBIAR la cantidad o CANCELAR (los alevines vuelven al stock).
  3. 15 días antes de la entrega la app le pide CONFIRMAR fecha, forma de entrega (en su criadero
     con GPS o retiro en el punto del importador) y forma de pago. Con transferencia o anticipo
     debe adjuntar el comprobante.
  4. PRIORIDAD: primero los confirmados (en el orden en que confirmaron) y después los pendientes
     (en el orden en que reservaron). Si por mortalidad faltan alevines, se cubre en ese orden.
  5. El administrador REGISTRA PAGOS (anticipo, saldo...) y marca "en camino" y "entregada".

PRIVACIDAD: el criadero solo ve sus reservas; una ajena "no existe" (404). El administrador ve todas.
"""
from contextlib import nullcontext
from datetime import date
from decimal import ROUND_HALF_UP, Decimal

from django.core import signing

from apps.avisos.services.servicio_avisos import dinero, miles
from apps.lotes.excepciones import LoteNoEncontrado
from apps.lotes.interfaces import RepositorioLotes
from apps.nucleo.excepciones import AccesoDenegado, ErrorValidacion, NoEncontrado, ReglaIncumplida
from apps.reservas.excepciones import (
    CantidadBajoMinimo,
    ComprobanteAjeno,
    ComprobanteInvalido,
    EliminacionNoPermitida,
    EstadoNoPermitido,
    FaltaComprobante,
    PagoInvalido,
    ReservaNoCancelable,
    ReservaNoEditable,
    ReservaNoEncontrada,
    SinOvasSuficientes,
    VentaCerrada,
)
from apps.reservas.interfaces import AlmacenComprobantes, RepositorioReservas

SAL_COMPROBANTE = "truchaconecta.comprobante"
VIGENCIA_ENLACE_SEGUNDOS = 3600  # 1 hora
PAGOS_CON_COMPROBANTE = ("transferencia", "anticipo")
TEXTO_ESTADO = {"en_camino": "va en camino", "entregada": "fue entregada", "cancelada": "fue cancelada"}


def calcular_total(cantidad, precio_unitario):
    """Total en dólares con 2 decimales (redondeo comercial)."""
    return (Decimal(cantidad) * Decimal(str(precio_unitario))).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)


def ordenar_por_prioridad(reservas):
    """Confirmadas primero (por fecha de confirmación); después pendientes (por fecha de reserva)."""
    def clave(r):
        confirmada = r.confirmada_en is not None and r.estado != "pendiente"
        return (0, r.confirmada_en, r.creado_en) if confirmada else (1, r.creado_en, r.creado_en)

    return sorted(reservas, key=clave)


def repartir(cantidad_total, reservas):
    """Cuántos alevines recibe cada reserva según la prioridad (por si hubo mortalidad)."""
    restante = cantidad_total
    filas = []
    for numero, reserva in enumerate(ordenar_por_prioridad(reservas), start=1):
        asignado = max(0, min(reserva.cantidad, restante))
        restante -= asignado
        cobertura = "completa" if asignado == reserva.cantidad else ("parcial" if asignado > 0 else "sin_stock")
        filas.append({"prioridad": numero, "reserva": reserva, "asignado": asignado, "cobertura": cobertura})
    return filas


class NotificadorNulo:
    def aviso_reserva(self, usuario_id, titulo, cuerpo, lote_id=None):
        return 0


class ServicioReservas:
    def __init__(
        self,
        reservas: RepositorioReservas,
        lotes: RepositorioLotes,
        almacen: AlmacenComprobantes,
        transaccion=nullcontext,
        notificador=None,
        reloj=None,
        hoy=None,
    ):
        # Todo llega desde fuera (principio D). "transaccion" es transaction.atomic en el servidor
        # real y un contexto vacío en las pruebas en memoria; reloj y hoy permiten fijar la fecha.
        self._reservas = reservas
        self._lotes = lotes
        self._almacen = almacen
        self._transaccion = transaccion
        self._notificador = notificador or NotificadorNulo()
        from django.utils import timezone

        self._reloj = reloj or timezone.now
        self._hoy = hoy or timezone.localdate

    # ------------------------------------------------------------------ lectura
    def listar(self, actor, lote_id=None):
        reservas = self._reservas.listar(None if actor.es_admin else actor.id, lote_id)
        self._anotar_prioridad(reservas)
        return reservas

    def obtener(self, actor, reserva_id):
        reserva = self._reservas.obtener_por_id(reserva_id)
        # Ajena o inexistente: la misma respuesta (404). Así no se confirma que el id existe.
        if reserva is None or (not actor.es_admin and reserva.usuario_id != actor.id):
            raise ReservaNoEncontrada()
        self._anotar_prioridad([reserva])
        return reserva

    def _anotar_prioridad(self, reservas):
        """Pone reserva.prioridad (1, 2, 3...) dentro de su venta; None si está cancelada o entregada."""
        ordenes = {}
        for reserva in reservas:
            reserva.prioridad = None
            if reserva.estado in ("cancelada", "entregada"):
                continue
            if reserva.lote_id not in ordenes:
                activas = [r for r in self._reservas.activas_de_venta(reserva.lote_id) if r.estado != "entregada"]
                ordenes[reserva.lote_id] = {r.id: i for i, r in enumerate(ordenar_por_prioridad(activas), start=1)}
            reserva.prioridad = ordenes[reserva.lote_id].get(reserva.id)

    # ------------------------------------------------------------------ 1. reservar
    def crear(self, actor, datos):
        if actor.es_admin:
            raise AccesoDenegado("El administrador no hace reservas: las hacen los criaderos.")
        lote_id, cantidad = datos["lote_id"], datos["cantidad"]
        with self._transaccion():
            lote = self._lotes.bloquear(lote_id)
            if lote is None:
                raise LoteNoEncontrado()
            if lote.estado != "abierta":
                raise VentaCerrada()
            if cantidad < lote.cantidad_minima:
                raise CantidadBajoMinimo(lote.cantidad_minima)
            if cantidad > self._lotes.disponible(lote_id):
                raise SinOvasSuficientes()
            reserva = self._reservas.crear(actor.id, lote, {"cantidad": cantidad, "total": calcular_total(cantidad, lote.precio_unitario)})
        self._anotar_prioridad([reserva])
        return reserva

    # ------------------------------------------------------------------ 2. cambiar / cancelar
    def modificar(self, actor, reserva_id, datos):
        actual = self.obtener(actor, reserva_id)
        if actor.es_admin:
            return self._cambiar_estado_admin(actual, datos)

        # CANCELAR lo decide el CRIADERO (dueño de la reserva): mientras esté reservada o confirmada.
        # Cuando ya va en camino o se entregó, ya no.
        if datos.get("estado") == "cancelada":
            if actual.estado not in ("pendiente", "confirmada"):
                raise ReservaNoCancelable()
            return self._reservas.actualizar(actual, {"estado": "cancelada"})
        # CAMBIAR LA CANTIDAD solo mientras NO haya confirmado (al confirmar gana prioridad).
        if actual.estado != "pendiente":
            raise ReservaNoEditable()
        if datos.get("estado") not in (None, "pendiente"):
            raise EstadoNoPermitido("Para confirmar usa «Confirmar reserva».")
        if "cantidad" not in datos:
            return actual
        cantidad = datos["cantidad"]
        with self._transaccion():
            lote = self._lotes.bloquear(actual.lote_id)
            if lote is None:
                raise LoteNoEncontrado()
            if cantidad < lote.cantidad_minima:
                raise CantidadBajoMinimo(lote.cantidad_minima)
            if cantidad > self._lotes.disponible(actual.lote_id, actual.id):
                raise SinOvasSuficientes()
            reserva = self._reservas.actualizar(actual, {"cantidad": cantidad, "total": calcular_total(cantidad, lote.precio_unitario)})
        self._anotar_prioridad([reserva])
        return reserva

    def _cambiar_estado_admin(self, actual, datos):
        cambios = {}
        if datos.get("fecha_entrega_estimada"):
            cambios["fecha_entrega_estimada"] = datos["fecha_entrega_estimada"]
        estado = datos.get("estado")
        if estado and estado != actual.estado:
            # El administrador DESPACHA (en camino / entregada). Cancelar le corresponde al criadero.
            permitidos = {
                "confirmada": {"en_camino", "entregada"},
                "en_camino": {"entregada", "confirmada"},
            }
            if estado not in permitidos.get(actual.estado, set()):
                raise EstadoNoPermitido(
                    "Cancelar la reserva le corresponde al criadero."
                    if estado == "cancelada"
                    else "Primero el criadero debe confirmar la reserva."
                    if actual.estado == "pendiente"
                    else "Ese cambio de estado no está permitido."
                )
            cambios["estado"] = estado
            if estado == "entregada":
                cambios["entregada_en"] = self._reloj()
        if not cambios:
            return actual
        reserva = self._reservas.actualizar(actual, cambios)
        if estado in TEXTO_ESTADO and "estado" in cambios:
            self._notificador.aviso_reserva(
                reserva.usuario_id, "Tu reserva " + TEXTO_ESTADO[estado], f"{reserva.lote.codigo} · {miles(reserva.cantidad)} alevines.", reserva.lote_id
            )
        self._anotar_prioridad([reserva])
        return reserva

    def eliminar(self, actor, reserva_id):
        actual = self.obtener(actor, reserva_id)
        if not actor.es_admin and actual.estado != "pendiente":
            raise EliminacionNoPermitida()
        self._reservas.eliminar(actual)

    # ------------------------------------------------------------------ 3. confirmar
    def confirmar(self, actor, reserva_id, datos):
        actual = self.obtener(actor, reserva_id)
        if actor.es_admin or actual.estado != "pendiente":
            raise ReglaIncumplida("Esta reserva ya no se puede confirmar.")
        lote = actual.lote
        errores = {}
        fecha = datos.get("fecha_entrega_estimada") or lote.fecha_entrega
        if fecha < self._hoy():
            errores["fechaEntrega"] = ["La fecha de entrega no puede estar en el pasado."]
        if datos["forma_entrega"] == "domicilio":
            ubicacion = (datos.get("ubicacion_entrega") or "").strip()
            if len(ubicacion) < 10:
                errores["ubicacionEntrega"] = ["Escribe la dirección de tu criadero (al menos 10 caracteres) o usa el GPS."]
        else:
            ubicacion = lote.punto_retiro or "Punto de retiro del importador"
            datos = {**datos, "latitud": None, "longitud": None}
        if errores:
            raise ErrorValidacion(errores)
        if datos["metodo_pago"] in PAGOS_CON_COMPROBANTE and not actual.comprobante:
            raise FaltaComprobante()
        cambios = {
            "estado": "confirmada",
            "confirmada_en": self._reloj(),
            "fecha_entrega_estimada": fecha,
            "forma_entrega": datos["forma_entrega"],
            "metodo_pago": datos["metodo_pago"],
            "ubicacion_entrega": ubicacion,
            "latitud": datos.get("latitud"),
            "longitud": datos.get("longitud"),
            "requiere_factura": datos.get("requiere_factura", False),
            "factura_nombre": datos.get("factura_nombre", ""),
            "factura_identificacion": datos.get("factura_identificacion", ""),
            "factura_email": datos.get("factura_email", ""),
        }
        reserva = self._reservas.actualizar(actual, cambios)
        self._anotar_prioridad([reserva])
        return reserva

    # ------------------------------------------------------------------ 5. pagos y entregas (admin)
    def registrar_pago(self, actor, reserva_id, monto):
        if not actor.es_admin:
            raise AccesoDenegado("Solo el administrador registra pagos.")
        actual = self.obtener(actor, reserva_id)
        if actual.estado == "cancelada":
            raise PagoInvalido("La reserva está cancelada.")
        monto = Decimal(str(monto)).quantize(Decimal("0.01"))
        saldo = actual.total - actual.monto_pagado
        if monto <= 0:
            raise PagoInvalido("El monto debe ser mayor que 0.")
        if monto > saldo:
            raise PagoInvalido(f"El monto no puede superar el saldo ({dinero(saldo)}).")
        reserva = self._reservas.actualizar(actual, {"monto_pagado": actual.monto_pagado + monto})
        texto = "Pago completo" if reserva.monto_pagado >= reserva.total else f"Saldo pendiente {dinero(reserva.total - reserva.monto_pagado)}"
        self._notificador.aviso_reserva(
            reserva.usuario_id, "Pago registrado", f"El importador registró {dinero(monto)} en tu reserva {reserva.lote.codigo}. {texto}.", reserva.lote_id
        )
        self._anotar_prioridad([reserva])
        return reserva

    def entregas(self, actor, lote_id):
        """Orden de entrega de una venta con lo que recibe cada criadero (panel del administrador)."""
        if not actor.es_admin:
            raise AccesoDenegado("Solo el administrador ve el orden de entrega.")
        lote = self._lotes.obtener_por_id(lote_id)
        if lote is None:
            raise LoteNoEncontrado()
        return lote, repartir(lote.cantidad_total, self._reservas.activas_de_venta(lote_id))

    # ------------------------------------------------------------------ historiales
    def historial_compras(self, actor, anio=None):
        anio = anio or self._hoy().year
        compras = self._reservas.entregadas_de(actor.id, anio)
        return {
            "anio": anio,
            "alevines": sum(c.cantidad for c in compras),
            "gastado": sum((c.total for c in compras), Decimal("0")),
            "compras": compras,
        }

    def historial_ventas(self, actor, desde=None, hasta=None, usuario_id=None):
        if not actor.es_admin:
            raise AccesoDenegado("Solo el administrador ve el historial de ventas.")
        hoy = self._hoy()
        desde = desde or date(hoy.year, 1, 1)
        hasta = hasta or date(hoy.year, 12, 31)
        if hasta < desde:
            raise ErrorValidacion({"hasta": ["La fecha final no puede ser antes de la inicial."]})
        ventas, importaciones = self._reservas.resumen_ventas(desde, hasta, usuario_id)
        ovas = sum(i["cantidad_ovas"] for i in importaciones if i["alevines_obtenidos"] is not None)
        obtenidos = sum(i["alevines_obtenidos"] for i in importaciones if i["alevines_obtenidos"] is not None)
        return {
            "desde": desde,
            "hasta": hasta,
            "vendidos": sum(v["vendidos"] for v in ventas),
            "entregados": sum(v["entregados"] for v in ventas),
            "entregas": sum(v["entregas"] for v in ventas),
            "cobrado": sum((v["cobrado"] for v in ventas), Decimal("0")),
            "saldo": sum((v["saldo"] for v in ventas), Decimal("0")),
            "ovas_importadas": sum(i["cantidad_ovas"] for i in importaciones),
            "mortalidad_porcentaje": round((ovas - obtenidos) * 100 / ovas, 1) if ovas else None,
            "ventas": ventas,
        }

    def criaderos(self, actor):
        if not actor.es_admin:
            raise AccesoDenegado()
        return self._reservas.criaderos()

    # ------------------------------------------------------------------ comprobante
    def _exigir_adjuntable(self, actor, reserva):
        if not actor.es_admin and reserva.estado not in ("pendiente", "confirmada"):
            raise ReglaIncumplida("Solo se puede adjuntar el comprobante a reservas pendientes o confirmadas.")

    def subir_comprobante(self, actor, reserva_id, archivo):
        """Paso 1: guardar la imagen en la carpeta privada. Devuelve su ruta."""
        reserva = self.obtener(actor, reserva_id)
        self._exigir_adjuntable(actor, reserva)
        return self._almacen.guardar(reserva.usuario_id, reserva.id, archivo)

    def vincular_comprobante(self, actor, reserva_id, ruta):
        """Paso 2: asociar la imagen guardada a la reserva (solo una ruta de ESA reserva)."""
        reserva = self.obtener(actor, reserva_id)
        self._exigir_adjuntable(actor, reserva)
        valida = (
            isinstance(ruta, str)
            and ruta.startswith(f"{reserva.usuario_id}/{reserva.id}-")
            and ruta.rsplit(".", 1)[-1] in ("jpg", "png", "webp")
            and self._almacen.existe(ruta)
        )
        if not valida:
            raise ComprobanteInvalido()
        reserva = self._reservas.guardar_comprobante(reserva, ruta)
        self._anotar_prioridad([reserva])
        return reserva

    def firmar_comprobante(self, actor, ruta):
        """El dueño o el administrador reciben un código firmado que vale 1 hora."""
        if not actor.es_admin and not str(ruta).startswith(f"{actor.id}/"):
            raise ComprobanteAjeno()
        return signing.dumps({"ruta": ruta}, salt=SAL_COMPROBANTE)

    def archivo_comprobante(self, token):
        """Devuelve (archivo abierto, ruta) de un comprobante a partir de un código firmado vigente."""
        try:
            ruta = signing.loads(token, salt=SAL_COMPROBANTE, max_age=VIGENCIA_ENLACE_SEGUNDOS)["ruta"]
        except signing.BadSignature as error:  # incluye SignatureExpired
            raise AccesoDenegado("El enlace del comprobante venció o no es válido.") from error
        if not self._almacen.existe(ruta):
            raise NoEncontrado("El comprobante no existe.")
        return self._almacen.abrir(ruta), ruta
