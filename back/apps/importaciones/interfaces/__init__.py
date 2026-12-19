"""Contratos del módulo de importaciones."""
from abc import ABC, abstractmethod


class RepositorioImportaciones(ABC):
    @abstractmethod
    def listar(self, anio=None, pais=None):
        """Importaciones con sus cifras (ventas, a la venta, reservados, vendido, cobrado)."""

    @abstractmethod
    def obtener_por_id(self, importacion_id):
        """La importación con sus cifras, o None."""

    @abstractmethod
    def siguiente_codigo(self, anio):
        """IMP-<año>-<número siguiente con 2 dígitos>."""

    @abstractmethod
    def asignado(self, importacion_id, excluir_venta_id=None):
        """Alevines ya puestos a la venta con esta importación (suma de sus ventas)."""

    @abstractmethod
    def crear(self, datos):
        """Inserta y devuelve la importación."""

    @abstractmethod
    def actualizar(self, importacion, datos):
        """Aplica los cambios y la devuelve."""

    @abstractmethod
    def tiene_ventas(self, importacion_id):
        """True si ya salieron ventas de ella (no se puede borrar)."""

    @abstractmethod
    def eliminar(self, importacion):
        """Borra la importación y sus documentos."""

    @abstractmethod
    def ventas(self, importacion_id):
        """Ventas de alevines que salieron de esta importación."""

    @abstractmethod
    def guardar_documento(self, importacion, nombre, tipo, contenido):
        """Guarda el archivo en la carpeta PRIVADA y devuelve el registro."""

    @abstractmethod
    def obtener_documento(self, importacion_id, documento_id):
        """El documento o None."""

    @abstractmethod
    def abrir_documento(self, documento):
        """El archivo abierto (disco o base de datos)."""

    @abstractmethod
    def eliminar_documento(self, documento):
        """Borra el registro y el archivo."""
