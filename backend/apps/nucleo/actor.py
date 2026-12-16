"""Quién hace la petición, en una forma simple que entienden los servicios.

Los servicios NO reciben el "request" de HTTP: reciben un Actor con lo mínimo que necesitan
saber (su id y si es administrador). Así se prueban sin servidor ni base de datos.
"""
from dataclasses import dataclass


@dataclass(frozen=True)
class Actor:
    id: int
    es_admin: bool


def actor_de(usuario) -> Actor:
    """Construye el Actor a partir del usuario que identificó el token."""
    perfil = getattr(usuario, "perfil", None)
    es_admin = bool(getattr(usuario, "is_superuser", False)) or getattr(perfil, "rol", "") == "admin"
    return Actor(id=usuario.id, es_admin=es_admin)
