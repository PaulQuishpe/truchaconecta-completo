"""Contrato de acceso a los usuarios (el servicio depende de esto, no del ORM: principio D)."""
from abc import ABC, abstractmethod


class RepositorioUsuarios(ABC):
    @abstractmethod
    def existe_email(self, email):
        """Indica si ya hay una cuenta con ese correo (sin distinguir mayúsculas)."""

    @abstractmethod
    def crear(self, nombre, email, password, telefono, negocio, rol):
        """Crea el usuario con la contraseña CIFRADA y su perfil; devuelve el usuario."""

    @abstractmethod
    def perfil_de(self, usuario):
        """Devuelve el perfil del usuario (lo crea si un superusuario antiguo no tenía)."""

    @abstractmethod
    def administradores(self):
        """Perfiles con rol de administrador, ordenados por nombre."""
