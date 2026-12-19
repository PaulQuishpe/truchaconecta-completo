"""Capa de modelos: una VENTA DE ALEVINES de trucha (la publica el administrador).

Cada venta nace de una importación (de cualquier origen). El administrador escribe cuántos
alevines hay a la venta, su talla, el precio, el mínimo por reserva y la fecha tentativa de
entrega. 15 días antes de esa fecha la app pide a los criaderos confirmar su reserva.
"""
import os
import uuid
from datetime import timedelta

from django.core.validators import MaxValueValidator, MinValueValidator
from django.db import models
from django.db.models.functions import Upper

from apps.nucleo.archivos import almacen_fotos


def ruta_foto(instancia, nombre_archivo):
    """Carpeta y nombre de la foto: lotes/<id>-<código-aleatorio>.<extensión>.

    NUNCA se usa el nombre que envía el celular (podría traer rutas peligrosas como "../").
    El código aleatorio evita que el teléfono muestre una foto vieja guardada en caché.
    """
    extension = os.path.splitext(nombre_archivo)[1].lower() or ".jpg"
    return f"lotes/{instancia.id}-{uuid.uuid4().hex[:8]}{extension}"


class Lote(models.Model):
    """Cada objeto es una fila de la tabla "lotes_lote" (una venta de alevines)."""

    class Estado(models.TextChoices):
        """Mismos valores que el tipo EstadoVenta de la app móvil."""

        ABIERTA = "abierta", "Abierta para reservar"
        CERRADA = "cerrada", "Cerrada (entregada)"

    # UUID: el identificador no es un número secuencial que se pueda adivinar.
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    # De qué importación salen estos alevines (PROTECT: no se borra una importación con ventas).
    importacion = models.ForeignKey(
        "importaciones.Importacion", on_delete=models.PROTECT, related_name="ventas", null=True, blank=True
    )
    # Lo genera el servidor si viene vacío: ALV-<año>-<número>.
    codigo = models.CharField(max_length=40)
    producto = models.CharField(max_length=120, default="Alevín de trucha arcoíris")
    # Compatibilidad con datos anteriores; ahora el origen sale de la importación.
    origen = models.CharField(max_length=80, blank=True)
    # PostgreSQL "integer" llega a 2.147.483.647: se limita a 2.000 millones de ovas.
    cantidad_total = models.PositiveIntegerField(validators=[MinValueValidator(1), MaxValueValidator(2_000_000_000)])
    precio_unitario = models.DecimalField(max_digits=10, decimal_places=4)
    # Fecha TENTATIVA de entrega de los alevines a los criaderos.
    fecha_entrega = models.DateField()
    estado = models.CharField(max_length=20, choices=Estado.choices, default=Estado.ABIERTA)
    doc_sanitaria = models.CharField(max_length=200, blank=True)
    # Talla o edad de los alevines (ej. "3-5 cm").
    talla = models.CharField(max_length=40, blank=True)
    # Mínimo de alevines por reserva.
    cantidad_minima = models.PositiveIntegerField(default=1)
    # Dónde retiran los criaderos que eligen "retiro en punto".
    punto_retiro = models.CharField(max_length=200, blank=True)
    # True cuando ya se mandó el aviso de "confirma tu reserva" (15 días antes).
    recordatorio_enviado = models.BooleanField(default=False)
    # Semana 7: foto opcional. La base solo guarda la RUTA del archivo (carpeta media/).
    foto = models.ImageField(upload_to=ruta_foto, storage=almacen_fotos, null=True, blank=True)
    creado_en = models.DateTimeField(auto_now_add=True)
    actualizado_en = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["fecha_entrega", "codigo"]
        constraints = [
            # Respaldo en la base: el código no se repite aunque cambien las mayúsculas.
            models.UniqueConstraint(Upper("codigo"), name="lote_codigo_unico_sin_mayusculas"),
        ]

    # Días antes de la entrega tentativa en que se pide confirmar la reserva.
    DIAS_CONFIRMACION = 15

    @property
    def fecha_confirmacion(self):
        """Desde este día los criaderos deben confirmar fecha, lugar y forma de pago."""
        return self.fecha_entrega - timedelta(days=self.DIAS_CONFIRMACION)

    def __str__(self):
        return f"{self.codigo} · {self.producto}"
