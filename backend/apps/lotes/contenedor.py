"""Punto de ensamblaje (Composition Root) del módulo de lotes.

Es el ÚNICO lugar donde se decide qué repositorio concreto usa el servicio.
Para cambiar el origen de los datos solo se modifica este archivo (principio O).
"""
from apps.lotes.repositories import RepositorioLotesDjango
from apps.lotes.services import ServicioLotes


def construir_repositorio_lotes():
    return RepositorioLotesDjango()


def construir_servicio_lotes():
    return ServicioLotes(construir_repositorio_lotes())
