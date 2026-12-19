"""Punto de ensamblaje del módulo de avisos."""
from django.conf import settings

from apps.avisos.repositories import EnviadorPushExpo, EnviadorPushNulo, RepositorioAvisosDjango
from apps.avisos.services import ServicioAvisos


def construir_servicio_avisos():
    push = EnviadorPushExpo() if getattr(settings, "ENVIAR_PUSH", False) else EnviadorPushNulo()
    return ServicioAvisos(RepositorioAvisosDjango(), push)
