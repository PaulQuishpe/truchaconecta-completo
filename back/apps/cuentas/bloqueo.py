"""Bloqueo temporal tras varios inicios de sesión FALLIDOS (sección 4 de la guía final).

TEORÍA — El throttling de DRF (429) cuenta TODAS las peticiones por minuto. Esto es distinto:
cuenta solo los intentos con contraseña equivocada, por CORREO y por IP. Al llegar al máximo,
ese correo (o esa IP) queda bloqueado unos minutos aunque luego escriba la clave correcta.

Los contadores viven en la caché de Django (memoria del proceso). Por eso en Docker el backend
corre con UN proceso de gunicorn y varios hilos: todos comparten el mismo contador.

Variables del .env:
  LOGIN_MAX_INTENTOS=5      fallos permitidos antes de bloquear
  LOGIN_BLOQUEO_MINUTOS=15  duración del bloqueo
"""
import math
import os
import time

from django.core.cache import cache
from rest_framework import status
from rest_framework.exceptions import APIException


def max_intentos() -> int:
    return int(os.getenv("LOGIN_MAX_INTENTOS", "5"))


def minutos_bloqueo() -> int:
    return int(os.getenv("LOGIN_BLOQUEO_MINUTOS", "15"))


class CuentaBloqueada(APIException):
    """429 con un mensaje claro para la app y la cabecera Retry-After (segundos)."""

    status_code = status.HTTP_429_TOO_MANY_REQUESTS
    default_code = "cuenta_bloqueada"

    def __init__(self, segundos: int):
        self.segundos = max(1, segundos)
        minutos = math.ceil(self.segundos / 60)
        super().__init__(
            f"Demasiados intentos fallidos. Por seguridad, el acceso está bloqueado {minutos} min. "
            "Intenta de nuevo más tarde."
        )


def _claves(email: str, ip: str):
    return [f"login-fallos:email:{email}", f"login-fallos:ip:{ip}"]


def verificar(email: str, ip: str) -> None:
    """Lanza CuentaBloqueada si el correo o la IP están bloqueados."""
    ahora = time.time()
    for clave in _claves(email, ip):
        hasta = cache.get(f"{clave}:hasta")
        if hasta and hasta > ahora:
            raise CuentaBloqueada(int(hasta - ahora))


def registrar_fallo(email: str, ip: str) -> None:
    """Suma un fallo; al llegar al máximo, bloquea ese correo o esa IP."""
    duracion = minutos_bloqueo() * 60
    for clave in _claves(email, ip):
        fallos = cache.get(clave, 0) + 1
        cache.set(clave, fallos, duracion)
        if fallos >= max_intentos():
            cache.set(f"{clave}:hasta", time.time() + duracion, duracion)
            cache.delete(clave)


def limpiar(email: str, ip: str) -> None:
    """Login correcto: los fallos anteriores de ese correo se olvidan (la IP no, por si la comparten)."""
    cache.delete(_claves(email, ip)[0])


def ip_de(request) -> str:
    """IP del cliente. Detrás del túnel HTTPS llega en X-Forwarded-For (primer valor)."""
    reenviada = request.META.get("HTTP_X_FORWARDED_FOR", "")
    return reenviada.split(",")[0].strip() or request.META.get("REMOTE_ADDR", "desconocida")
