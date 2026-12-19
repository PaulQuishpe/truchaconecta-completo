"""Punto de ensamblaje del módulo de importaciones."""
from django.conf import settings

from apps.importaciones.repositories import RepositorioImportacionesDjango
from apps.importaciones.services import ServicioImportaciones


def construir_repositorio_importaciones():
    return RepositorioImportacionesDjango()


def construir_servicio_importaciones():
    return ServicioImportaciones(construir_repositorio_importaciones(), settings.DOCUMENTO_MAX_BYTES)
