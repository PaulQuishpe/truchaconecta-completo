"""Punto de ensamblaje (Composition Root) del módulo de reservas."""
from django.db import transaction

from apps.lotes.contenedor import construir_repositorio_lotes
from apps.reservas.repositories import AlmacenComprobantesDisco, RepositorioReservasDjango
from apps.reservas.services import ServicioReservas


def construir_servicio_reservas():
    return ServicioReservas(
        RepositorioReservasDjango(),
        construir_repositorio_lotes(),
        AlmacenComprobantesDisco(),
        transaccion=transaction.atomic,
    )
