"""Lógica de negocio de las VENTAS DE ALEVINES. No sabe de HTTP ni de SQL.

Reglas:
  - Cada venta sale de una importación y no puede poner a la venta más alevines de los que
    quedan sin asignar en ella.
  - El código se genera solo (ALV-<año de entrega>-<número>) si no se escribe.
  - Al publicar una venta ABIERTA se avisa a todos los criaderos (bandeja + push).
  - El administrador puede BAJAR la cantidad por mortalidad aunque ya haya reservas: la prioridad
    decide quién recibe (ver ServicioReservas.entregas).
  - Los criaderos solo ven las ventas abiertas.
"""
from apps.lotes.excepciones import CodigoDuplicado, LoteConReservas, LoteNoEncontrado, SinAlevinesEnImportacion
from apps.lotes.interfaces import RepositorioLotes
from apps.nucleo.excepciones import ErrorValidacion


class NotificadorNulo:
    def nueva_venta(self, lote):
        return 0


class ServicioLotes:
    def __init__(self, repositorio: RepositorioLotes, importaciones=None, notificador=None):
        # Todo llega desde fuera (principio D): repositorio de ventas, de importaciones y avisos.
        self._repositorio = repositorio
        self._importaciones = importaciones
        self._notificador = notificador or NotificadorNulo()

    def listar(self, texto=None, estado=None, solo_abiertas=False):
        texto = texto.strip() if texto else None
        if solo_abiertas:
            estado = "abierta"
        return self._repositorio.listar(texto or None, estado or None)

    def obtener(self, lote_id):
        lote = self._repositorio.obtener_por_id(lote_id)
        if lote is None:
            raise LoteNoEncontrado()
        return lote

    def crear(self, datos):
        datos = dict(datos)
        # Una venta NUEVA siempre se publica abierta (para eso se crea: que los criaderos reserven).
        datos["estado"] = "abierta"
        self._validar_importacion(datos.get("importacion_id"), datos["cantidad_total"])
        if not datos.get("codigo"):
            datos["codigo"] = self._repositorio.siguiente_codigo(datos["fecha_entrega"].year)
        self._validar_codigo_disponible(datos["codigo"])
        lote = self._repositorio.crear(datos)
        if lote.estado == "abierta":
            self._notificador.nueva_venta(lote)
        return lote

    def actualizar(self, lote_id, datos):
        lote = self.obtener(lote_id)
        datos = dict(datos)
        if datos.get("codigo"):
            self._validar_codigo_disponible(datos["codigo"], excluir_id=lote.id)
        else:
            datos.pop("codigo", None)
        importacion_id = datos.get("importacion_id", lote.importacion_id)
        cantidad = datos.get("cantidad_total", lote.cantidad_total)
        reabre = lote.estado != "abierta" and datos.get("estado") == "abierta"
        # Al cerrar una venta, sus alevines sin reservar vuelven a la importación; por eso al
        # REABRIRLA hay que comprobar que sigan libres (quizá ya se usaron en otra venta).
        if "importacion_id" in datos or cantidad > lote.cantidad_total or reabre:
            self._validar_importacion(importacion_id, cantidad, excluir_venta_id=lote.id)
        return self._repositorio.actualizar(lote, datos)

    def eliminar(self, lote_id):
        lote = self.obtener(lote_id)
        # Regla: una venta con reservas no se borra (se perdería el historial de los criaderos).
        if self._repositorio.tiene_reservas(lote.id):
            raise LoteConReservas()
        self._repositorio.eliminar(lote)

    def subir_foto(self, lote_id, archivo):
        """Adjunta la foto. El archivo ya llega validado (imagen real, JPG/PNG, máximo 2 MB)."""
        return self._repositorio.guardar_foto(self.obtener(lote_id), archivo)

    def _validar_codigo_disponible(self, codigo, excluir_id=None):
        """El código no se repite (sin distinguir mayúsculas). 409."""
        if self._repositorio.existe_codigo(codigo, excluir_id):
            raise CodigoDuplicado()

    def _validar_importacion(self, importacion_id, cantidad, excluir_venta_id=None):
        if self._importaciones is None or importacion_id is None:
            return
        importacion = self._importaciones.obtener_por_id(importacion_id)
        if importacion is None:
            raise ErrorValidacion({"importacionId": ["La importación no existe."]})
        quedan = importacion.capacidad_venta - self._importaciones.asignado(importacion_id, excluir_venta_id)
        if cantidad > quedan:
            raise SinAlevinesEnImportacion(max(0, quedan))
