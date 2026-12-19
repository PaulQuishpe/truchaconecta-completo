"""Traducen entre el JSON de la app móvil y los datos de un usuario.

Validan la FORMA (tipos, longitudes, formato de correo). Las reglas de NEGOCIO
(correo repetido, contraseña débil) las aplica el servicio.
"""
from django.core.validators import RegexValidator
from rest_framework import serializers


class RegistroSerializer(serializers.Serializer):
    nombre = serializers.CharField(min_length=3, max_length=120, error_messages={"min_length": "El nombre debe tener al menos 3 caracteres."})
    email = serializers.EmailField(max_length=150, error_messages={"invalid": "Escribe un correo válido."})
    # write_only: la contraseña se recibe, pero JAMÁS se devuelve. trim_whitespace=False: los espacios cuentan.
    password = serializers.CharField(write_only=True, trim_whitespace=False, max_length=128)
    telefono = serializers.CharField(
        validators=[RegexValidator(r"^\d{7,15}$", "El teléfono debe tener entre 7 y 15 dígitos.")]
    )
    negocio = serializers.CharField(min_length=2, max_length=120, error_messages={"min_length": "Escribe el nombre de tu negocio o criadero."})


class AdministradorSerializer(serializers.Serializer):
    """Datos para que un administrador cree OTRO administrador (no lleva «negocio»: es el importador)."""

    nombre = serializers.CharField(min_length=3, max_length=120, error_messages={"min_length": "El nombre debe tener al menos 3 caracteres."})
    email = serializers.EmailField(max_length=150, error_messages={"invalid": "Escribe un correo válido."})
    password = serializers.CharField(write_only=True, trim_whitespace=False, max_length=128)
    telefono = serializers.CharField(
        validators=[RegexValidator(r"^\d{7,15}$", "El teléfono debe tener entre 7 y 15 dígitos.")]
    )


class LoginSerializer(serializers.Serializer):
    email = serializers.CharField()
    password = serializers.CharField(write_only=True, trim_whitespace=False)


class RefreshSerializer(serializers.Serializer):
    refresh = serializers.CharField()


class PerfilSerializer(serializers.Serializer):
    """Datos públicos de la persona (nunca incluye la contraseña). Mismos campos que Perfil en la app."""

    id = serializers.CharField(source="usuario.id")
    nombre = serializers.CharField()
    email = serializers.CharField(source="usuario.email")
    telefono = serializers.CharField()
    negocio = serializers.CharField()
    rol = serializers.CharField()


class TokensSerializer(serializers.Serializer):
    access = serializers.CharField(help_text="Token de acceso (15 min). Va en Authorization: Bearer")
    refresh = serializers.CharField(help_text="Refresh (7 días). Solo para /api/auth/token/refrescar/")


class SesionSerializer(TokensSerializer):
    perfil = PerfilSerializer()
