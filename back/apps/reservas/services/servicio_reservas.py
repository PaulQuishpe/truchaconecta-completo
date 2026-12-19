"""Lógica de negocio de las reservas. No sabe de HTTP ni de SQL.

PRIVACIDAD: el negociante solo ve y modifica SUS reservas; una ajena "no existe" (404).
El administrador ve todas. El dueño de una reserva nueva es SIEMPRE el usuario del token.
"""
from contextlib import nullcontext
from decimal import ROUND_HALF_UP, Decimal

from django.core import signing

from apps.lotes.excepciones import LoteNoEncontrado
from apps.lotes.interfaces import RepositorioLotes
from apps.nucleo.excepciones import AccesoDenegado, NoEncontrado, ReglaIncumplida
from apps.reservas.excepciones import (
    ComprobanteAjeno,
    ComprobanteInvalido,
    EliminacionNoPermitida,
    FaltaComprobante,
    ReservaNoEditable,
    ReservaNoEncontrada,
    SinOvasSuficientes,
)
from apps.reservas.interfaces import AlmacenComprobantes, RepositorioReservas

SAL_COMPROBANTE = "truchaconecta.comprobante"
VIGENCIA_ENLACE_SEGUNDOS = 3600  # 1 hora


def calcular_total(cantidad, precio_unitario):
    """Total en dólares con 2 decimales (redondeo comercial)."""
    return (Decimal(cantidad) * Decimal(str(precio_unitario))).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)


class ServicioReservas:
    def __init__(
        self,
        reservas: RepositorioReservas,
        lotes: RepositorioLotes,
        almacen: AlmacenComprobantes,
        transaccion=nullcontext,
    ):
        # Todo llega desde fuera (principio D). "transaccion" es transaction.atomic en el servidor
        # real y un contexto vacío en las pruebas en memoria.
        self._reservas = reservas
        self._lotes = lotes
        self._almacen = almacen
        self._transaccion = transaccion

    # ------------------------------------------------------------------ lectura
    def listar(self, actor):
        return self._reservas.listar(None if actor.es_admin else actor.id)

    def obtener(self, actor, reserva_id):
        reserva = self._reservas.obtener_por_id(reserva_id)
        # Ajena o inexistente: la misma respuesta (404). Así no se confirma que el id existe.
        if reserva is None or (not actor.es_admin and reserva.usuario_id != actor.id):
            raise ReservaNoEncontrada()
        return reserva

    # ------------------------------------------------------------------ escritura
    def crear(self, actor, datos):
        datos = dict(datos)
        lote_id = datos.pop("lote_id")
        datos.pop("estado", None)  # Una reserva nueva SIEMPRE nace pendiente y sin fecha de entrega.
        datos.pop("fecha_entrega_estimada", None)
        with self._transaccion():
            lote = self._lotes.bloquear(lote_id)
            if lote is None:
                raise LoteNoEncontrado()
            if datos["cantidad"] > self._lotes.disponible(lote_id):
                raise SinOvasSuficientes()
            datos["total"] = calcular_total(datos["cantidad"], lote.precio_unitario)
            return self._reservas.crear(actor.id, lote, datos)

    def actualizar(self, actor, reserva_id, datos):
        actual = self.obtener(actor, reserva_id)
        datos = dict(datos)
        datos.pop("lote_id", None)  # El lote de una reserva no se cambia.

        if actor.es_admin:
            estado = datos.get("estado") or actual.estado
            fecha = datos.get("fecha_entrega_estimada", actual.fecha_entrega_estimada)
        else:
            # El negociante solo modifica reservas pendientes y solo puede cancelarlas, no confirmarlas.
            if actual.estado != "pendiente":
                raise ReservaNoEditable()
            estado = "cancelada" if datos.get("estado") == "cancelada" else "pendiente"
            fecha = actual.fecha_entrega_estimada

        if estado in ("confirmada", "entregada") and datos["metodo_pago"] != "efectivo" and not actual.comprobante:
            raise FaltaComprobante()

        with self._transaccion():
            lote = self._lotes.bloquear(actual.lote_id)
            if lote is None:
                raise LoteNoEncontrado()
            if estado != "cancelada" and datos["cantidad"] > self._lotes.disponible(actual.lote_id, actual.id):
                raise SinOvasSuficientes()
            datos.update(
                estado=estado,
                fecha_entrega_estimada=fecha,
                total=calcular_total(datos["cantidad"], lote.precio_unitario),
            )
            return self._reservas.actualizar(actual, datos)

    def eliminar(self, actor, reserva_id):
        actual = self.obtener(actor, reserva_id)
        if not actor.es_admin and actual.estado != "pendiente":
            raise EliminacionNoPermitida()
        self._reservas.eliminar(actual)

    # ------------------------------------------------------------------ comprobante
    def _exigir_adjuntable(self, actor, reserva):
        if not actor.es_admin and reserva.estado != "pendiente":
            raise ReglaIncumplida("Solo se puede adjuntar el comprobante a reservas pendientes.")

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
        return self._reservas.guardar_comprobante(reserva, ruta)

    def firmar_comprobante(self, actor, ruta):
        """El dueño o el administrador reciben un código firmado que vale 1 hora."""
        if not actor.es_admin and not str(ruta).startswith(f"{actor.id}/"):
            raise ComprobanteAjeno()
        return signing.dumps({"ruta": ruta}, salt=SAL_COMPROBANTE)

    def archivo_comprobante(self, token):
        """Devuelve la ruta en disco de un comprobante a partir de un código firmado vigente."""
        try:
            ruta = signing.loads(token, salt=SAL_COMPROBANTE, max_age=VIGENCIA_ENLACE_SEGUNDOS)["ruta"]
        except signing.BadSignature as error:  # incluye SignatureExpired
            raise AccesoDenegado("El enlace del comprobante venció o no es válido.") from error
        if not self._almacen.existe(ruta):
            raise NoEncontrado("El comprobante no existe.")
        return self._almacen.ruta_en_disco(ruta)
