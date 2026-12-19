"""Permisos por rol."""
from rest_framework.permissions import SAFE_METHODS, BasePermission

from apps.nucleo.actor import actor_de


class EsAdministradorOSoloLectura(BasePermission):
    """Cualquier usuario autenticado puede CONSULTAR; solo el administrador puede crear, editar o borrar."""

    message = "Solo el administrador puede modificar los lotes."

    def has_permission(self, request, view):
        if request.method in SAFE_METHODS:
            return True
        return actor_de(request.user).es_admin
