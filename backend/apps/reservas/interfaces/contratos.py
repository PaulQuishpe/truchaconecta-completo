"""Contratos del módulo de reservas (principios D e I)."""
from abc import ABC, abstractmethod


class RepositorioReservas(ABC):
    @abstractmethod
    def listar(self, usuario_id=None):
        """Reservas de ese usuario; con None, todas (administrador)."""

    @abstractmethod
    def obtener_por_id(self, reserva_id):
        """La reserva o None. La privacidad la decide el servicio."""

    @abstractmethod
    def crear(self, usuario_id, lote, datos):
        """Inserta la reserva (datos ya limpios, incluido el total) y la devuelve."""

    @abstractmethod
    def actualizar(self, reserva, datos):
        """Aplica los cambios y devuelve la reserva."""

    @abstractmethod
    def eliminar(self, reserva):
        """Borra la reserva."""

    @abstractmethod
    def guardar_comprobante(self, reserva, ruta):
        """Asocia la ruta del comprobante a la reserva."""


class AlmacenComprobantes(ABC):
    """Dónde se guardan las imágenes de los comprobantes (carpeta PRIVADA)."""

    @abstractmethod
    def guardar(self, usuario_id, reserva_id, archivo):
        """Guarda el archivo y devuelve su ruta relativa: "<usuario>/<reserva>-<marca>.<ext>"."""

    @abstractmethod
    def existe(self, ruta):
        """True si el archivo existe."""

    @abstractmethod
    def ruta_en_disco(self, ruta):
        """Ruta absoluta para enviarlo (sin permitir salir de la carpeta con "../")."""
