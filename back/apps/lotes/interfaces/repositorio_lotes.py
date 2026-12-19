"""Contratos de acceso a los lotes.

Sin ellos, el servicio quedaría atado al ORM de Django. Con ellos, el servicio solo conoce el
contrato (principio D) y las pruebas usan un repositorio en memoria (principios O y L).
Lectura y escritura van en interfaces pequeñas (principio I).
"""
from abc import ABC, abstractmethod


class LectorLotes(ABC):
    @abstractmethod
    def listar(self, texto=None, estado=None):
        """Lotes con su "disponible" calculado, filtrados por texto (código o producto) y estado."""

    @abstractmethod
    def obtener_por_id(self, lote_id):
        """El lote con su "disponible", o None si no existe."""

    @abstractmethod
    def existe_codigo(self, codigo, excluir_id=None):
        """True si OTRO lote ya usa ese código (sin distinguir mayúsculas)."""

    @abstractmethod
    def tiene_reservas(self, lote_id):
        """True si el lote tiene reservas (no se puede borrar)."""

    @abstractmethod
    def disponible(self, lote_id, excluir_reserva_id=None):
        """Ovas sin reservar (las canceladas no cuentan; se puede excluir la reserva que se edita)."""


class EscritorLotes(ABC):
    @abstractmethod
    def siguiente_codigo(self, anio):
        """ALV-<año>-<número siguiente con 3 dígitos>."""

    @abstractmethod
    def crear(self, datos):
        """Inserta el lote y lo devuelve con su "disponible"."""

    @abstractmethod
    def actualizar(self, lote, datos):
        """Aplica los cambios y devuelve el lote actualizado."""

    @abstractmethod
    def eliminar(self, lote):
        """Borra el lote (y su foto del disco)."""

    @abstractmethod
    def guardar_foto(self, lote, archivo):
        """Guarda la foto (reemplaza la anterior) y devuelve el lote."""

    @abstractmethod
    def bloquear(self, lote_id):
        """Bloquea la fila hasta terminar la transacción (evita sobre-reservas simultáneas)."""


class RepositorioLotes(LectorLotes, EscritorLotes, ABC):
    """Contrato completo que necesitan los servicios de lotes y reservas."""
