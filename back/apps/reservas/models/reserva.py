"""Capa de modelos: una reserva de ovas que hace un negociante sobre un lote."""
import uuid

from django.conf import settings
from django.db import models

from apps.lotes.models import Lote


class Reserva(models.Model):
    class MetodoPago(models.TextChoices):
        TRANSFERENCIA = "transferencia", "Transferencia"
        DEPOSITO = "deposito", "Depósito"
        EFECTIVO = "efectivo", "Efectivo"

    class Estado(models.TextChoices):
        PENDIENTE = "pendiente", "Pendiente"
        CONFIRMADA = "confirmada", "Confirmada"
        ENTREGADA = "entregada", "Entregada"
        CANCELADA = "cancelada", "Cancelada"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    # DUEÑO de la reserva: base de la privacidad (cada negociante solo ve las suyas).
    usuario = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="reservas")
    # PROTECT: no se puede borrar un lote que tiene reservas.
    lote = models.ForeignKey(Lote, on_delete=models.PROTECT, related_name="reservas")
    cantidad = models.PositiveIntegerField()
    # El total lo calcula el SERVIDOR (cantidad × precio del lote): el cliente no lo puede inventar.
    total = models.DecimalField(max_digits=14, decimal_places=2)
    metodo_pago = models.CharField(max_length=20, choices=MetodoPago.choices)
    requiere_factura = models.BooleanField(default=False)
    factura_nombre = models.CharField(max_length=150, blank=True)
    factura_identificacion = models.CharField(max_length=13, blank=True)
    factura_email = models.EmailField(blank=True)
    ubicacion_entrega = models.TextField()
    # Semana 7: punto GPS de entrega ("Usar mi ubicación"), opcional.
    latitud = models.FloatField(null=True, blank=True)
    longitud = models.FloatField(null=True, blank=True)
    # La define el administrador al confirmar.
    fecha_entrega_estimada = models.DateField(null=True, blank=True)
    estado = models.CharField(max_length=20, choices=Estado.choices, default=Estado.PENDIENTE)
    # Ruta PRIVADA del comprobante (carpeta comprobantes/, no se publica). Vacío = sin comprobante.
    comprobante = models.CharField(max_length=255, blank=True)
    creado_en = models.DateTimeField(auto_now_add=True)
    actualizado_en = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-creado_en"]

    def __str__(self):
        return f"{self.lote.codigo} · {self.cantidad} ovas · {self.estado}"
