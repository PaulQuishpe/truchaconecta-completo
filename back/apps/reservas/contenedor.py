"""Punto de ensamblaje (Composition Root) del módulo de reservas."""
from django.db import transaction

from apps.avisos.contenedor import construir_servicio_avisos
from apps.lotes.contenedor import construir_repositorio_lotes
from apps.reservas.repositories import AlmacenComprobantesArchivos, RepositorioReservasDjango
from apps.reservas.services import ServicioReservas


def construir_servicio_reservas():
    return ServicioReservas(
        RepositorioReservasDjango(),
        construir_repositorio_lotes(),
        AlmacenComprobantesArchivos(),
        transaccion=transaction.atomic,
        notificador=construir_servicio_avisos(),
    )
