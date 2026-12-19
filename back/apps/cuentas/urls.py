"""Rutas del módulo de cuentas. Se montan bajo /api/auth/ (ver config/urls.py)."""
from django.urls import path

from apps.cuentas.controllers import (
    ControladorAdministradores,
    ControladorLogin,
    ControladorLogout,
    ControladorPerfil,
    ControladorRefrescar,
    ControladorRegistro,
)

urlpatterns = [
    path("registro/", ControladorRegistro.as_view(), name="registro"),
    path("token/", ControladorLogin.as_view(), name="login"),
    path("token/refrescar/", ControladorRefrescar.as_view(), name="token-refrescar"),
    path("logout/", ControladorLogout.as_view(), name="logout"),
    path("perfil/", ControladorPerfil.as_view(), name="perfil"),
    path("administradores/", ControladorAdministradores.as_view(), name="administradores"),
]
