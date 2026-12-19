"""python manage.py enviar_recordatorios

Envía el aviso "Confirma tu reserva" a los criaderos con reservas PENDIENTES cuando faltan
15 días (o menos) para la entrega tentativa. Cada venta se recuerda una sola vez.
En Docker lo ejecuta el servicio "avisos" cada hora (docker-compose.yml).
"""
from django.core.management.base import BaseCommand
from django.utils import timezone

from apps.avisos.contenedor import construir_servicio_avisos


class Command(BaseCommand):
    help = "Avisa a los criaderos que deben confirmar su reserva (15 días antes de la entrega)"

    def handle(self, *args, **opciones):
        total = construir_servicio_avisos().enviar_recordatorios(timezone.localdate())
        self.stdout.write(self.style.SUCCESS(f"Recordatorios enviados: {total}"))
