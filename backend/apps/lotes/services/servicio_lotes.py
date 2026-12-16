"""Lógica de negocio de los lotes. No sabe de HTTP ni de SQL."""
from apps.lotes.excepciones import CodigoDuplicado, LoteConReservas, LoteNoEncontrado
from apps.lotes.interfaces import RepositorioLotes


class ServicioLotes:
    def __init__(self, repositorio: RepositorioLotes):
        # El repositorio llega desde fuera (inyección de dependencias, principio D).
        self._repositorio = repositorio

    def listar(self, texto=None, estado=None):
        # Se limpia el texto: " ova " y "ova" buscan lo mismo.
        texto = texto.strip() if texto else None
        return self._repositorio.listar(texto or None, estado or None)

    def obtener(self, lote_id):
        lote = self._repositorio.obtener_por_id(lote_id)
        if lote is None:
            raise LoteNoEncontrado()
        return lote

    def crear(self, datos):
        self._validar_codigo_disponible(datos["codigo"])
        return self._repositorio.crear(datos)

    def actualizar(self, lote_id, datos):
        lote = self.obtener(lote_id)
        if "codigo" in datos:
            self._validar_codigo_disponible(datos["codigo"], excluir_id=lote.id)
        return self._repositorio.actualizar(lote, datos)

    def eliminar(self, lote_id):
        lote = self.obtener(lote_id)
        # Regla: un lote con reservas no se borra (se perdería el historial de los negociantes).
        if self._repositorio.tiene_reservas(lote.id):
            raise LoteConReservas()
        self._repositorio.eliminar(lote)

    def subir_foto(self, lote_id, archivo):
        """Adjunta la foto. El archivo ya llega validado (imagen real, JPG/PNG, máximo 2 MB)."""
        return self._repositorio.guardar_foto(self.obtener(lote_id), archivo)

    def _validar_codigo_disponible(self, codigo, excluir_id=None):
        """Regla de negocio: el código del lote no se repite (sin distinguir mayúsculas). 409."""
        if self._repositorio.existe_codigo(codigo, excluir_id):
            raise CodigoDuplicado()
