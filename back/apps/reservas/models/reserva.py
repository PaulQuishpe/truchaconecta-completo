"""Capa de modelos: una reserva de alevines que hace un criadero (negociante) sobre una venta."""
import uuid

from django.conf import settings
from django.db import models

from apps.lotes.models import Lote


class Reserva(models.Model):
    class MetodoPago(models.TextChoices):
        """El criadero elige cómo paga; el administrador marca lo que recibe."""

        TRANSFERENCIA = "transferencia", "Transferencia (con comprobante)"
        ANTICIPO = "anticipo", "Anticipo y saldo a la entrega"
        CONTRA_ENTREGA = "contra_entrega", "Pago contra entrega"
        TARJETA = "tarjeta", "Tarjeta"

    class Estado(models.TextChoices):
        PENDIENTE = "pendiente", "Pendiente"  # reservó; aún no confirma fecha, lugar y pago
        CONFIRMADA = "confirmada", "Confirmada"
        EN_CAMINO = "en_camino", "En camino"
        ENTREGADA = "entregada", "Entregada"
        CANCELADA = "cancelada", "Cancelada"

    class FormaEntrega(models.TextChoices):
        DOMICILIO = "domicilio", "Entrega en el criadero"
        RETIRO = "retiro", "Retiro en el punto del importador"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    # DUEÑO de la reserva: base de la privacidad (cada negociante solo ve las suyas).
    usuario = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="reservas")
    # PROTECT: no se puede borrar un lote que tiene reservas.
    lote = models.ForeignKey(Lote, on_delete=models.PROTECT, related_name="reservas")
    cantidad = models.PositiveIntegerField()
    # El total lo calcula el SERVIDOR (cantidad × precio del lote): el cliente no lo puede inventar.
    total = models.DecimalField(max_digits=14, decimal_places=2)
    # Se eligen al CONFIRMAR (15 días antes); al reservar pueden quedar vacíos.
    metodo_pago = models.CharField(max_length=20, choices=MetodoPago.choices, blank=True)
    forma_entrega = models.CharField(max_length=20, choices=FormaEntrega.choices, blank=True)
    # Cuándo confirmó: decide la PRIORIDAD (los confirmados primero, por orden de confirmación).
    confirmada_en = models.DateTimeField(null=True, blank=True)
    # Lo que el administrador marcó como recibido (anticipo, saldo o total).
    monto_pagado = models.DecimalField(max_digits=14, decimal_places=2, default=0)
    # Cuándo se entregó: base del historial de compras del criadero.
    entregada_en = models.DateTimeField(null=True, blank=True)
    requiere_factura = models.BooleanField(default=False)
    factura_nombre = models.CharField(max_length=150, blank=True)
    factura_identificacion = models.CharField(max_length=13, blank=True)
    factura_email = models.EmailField(blank=True)
    ubicacion_entrega = models.TextField(blank=True)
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
        return f"{self.lote.codigo} · {self.cantidad} alevines · {self.estado}"

    @property
    def saldo(self):
        return self.total - self.monto_pagado
