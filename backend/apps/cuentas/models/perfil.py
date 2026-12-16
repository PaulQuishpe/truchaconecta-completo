"""Capa de modelos: datos de negocio de cada persona registrada.

Django ya trae la tabla de usuarios (usuario, correo, contraseña cifrada). El Perfil agrega
lo propio de TruchaConecta: nombre visible, teléfono, negocio y ROL.
En TruchaConecta el nombre de usuario de Django ES el correo (en minúsculas): se inicia sesión con él.
"""
from django.conf import settings
from django.db import models


class Perfil(models.Model):
    class Rol(models.TextChoices):
        """Valores permitidos; son los mismos del tipo Rol de la app móvil."""

        ADMIN = "admin", "Administrador (importador)"
        NEGOCIANTE = "negociante", "Negociante (criadero)"

    # Un perfil por usuario. on_delete=CASCADE: si se borra el usuario, se borra su perfil.
    usuario = models.OneToOneField(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="perfil")
    nombre = models.CharField(max_length=120)
    telefono = models.CharField(max_length=20, blank=True)
    negocio = models.CharField(max_length=120, blank=True)
    # El registro público SIEMPRE crea negociantes; el administrador se crea con "crear_admin".
    rol = models.CharField(max_length=20, choices=Rol.choices, default=Rol.NEGOCIANTE)

    def __str__(self):
        return f"{self.nombre} ({self.rol})"
