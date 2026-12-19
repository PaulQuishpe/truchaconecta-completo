"""Emisión de los tokens JWT (SimpleJWT).

access  = vida corta (15 min): va en cada petición (Authorization: Bearer ...).
refresh = vida larga (7 días): solo sirve para pedir un access nuevo en /api/auth/token/refrescar/.
"""
from django.contrib.auth.models import update_last_login
from rest_framework_simplejwt.tokens import RefreshToken


def emitir_tokens(usuario):
    refresh = RefreshToken.for_user(usuario)
    update_last_login(None, usuario)
    return {"access": str(refresh.access_token), "refresh": str(refresh)}
