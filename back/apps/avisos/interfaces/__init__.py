"""Contratos del módulo de avisos (principio D: los servicios no conocen el ORM ni Expo)."""
from abc import ABC, abstractmethod


class RepositorioAvisos(ABC):
    @abstractmethod
    def ids_criaderos(self):
        """Ids de todos los usuarios con rol negociante (criaderos)."""

    @abstractmethod
    def crear(self, usuario_ids, tipo, titulo, cuerpo, lote_id=None):
        """Guarda un aviso para cada usuario."""

    @abstractmethod
    def listar(self, usuario_id):
        """Avisos del usuario, del más nuevo al más viejo."""

    @abstractmethod
    def marcar_leido(self, usuario_id, aviso_id):
        """Marca un aviso propio como leído; devuelve False si no existe o es ajeno."""

    @abstractmethod
    def marcar_todos(self, usuario_id):
        """Marca todos los avisos del usuario como leídos."""

    @abstractmethod
    def tokens(self, usuario_ids):
        """Tokens de Expo de esos usuarios."""

    @abstractmethod
    def registrar_token(self, usuario_id, token):
        """Guarda (o reasigna) el token del celular."""

    @abstractmethod
    def borrar_token(self, token):
        """Olvida un token (al cerrar sesión o si Expo dice que ya no existe)."""

    @abstractmethod
    def ventas_para_recordar(self, hoy):
        """Ventas abiertas cuya fecha de confirmación ya llegó y aún no se avisó."""

    @abstractmethod
    def ids_con_reserva_pendiente(self, lote_id):
        """Criaderos con reservas PENDIENTES (sin confirmar) en esa venta."""

    @abstractmethod
    def marcar_recordada(self, lote_id):
        """Anota que ya se envió el recordatorio de esa venta."""


class EnviadorPush(ABC):
    @abstractmethod
    def enviar(self, tokens, titulo, cuerpo, datos=None):
        """Envía la notificación a esos celulares. Nunca debe lanzar error (el aviso ya quedó guardado)."""
