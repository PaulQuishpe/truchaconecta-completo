"""Capa de modelos: un lote de ovas de trucha importado (lo registra el administrador)."""
import os
import uuid

from django.core.validators import MaxValueValidator, MinValueValidator
from django.db import models
from django.db.models.functions import Upper


def ruta_foto(instancia, nombre_archivo):
    """Carpeta y nombre de la foto: lotes/<id>-<código-aleatorio>.<extensión>.

    NUNCA se usa el nombre que envía el celular (podría traer rutas peligrosas como "../").
    El código aleatorio evita que el teléfono muestre una foto vieja guardada en caché.
    """
    extension = os.path.splitext(nombre_archivo)[1].lower() or ".jpg"
    return f"lotes/{instancia.id}-{uuid.uuid4().hex[:8]}{extension}"


class Lote(models.Model):
    """Cada objeto equivale a una fila de la tabla "lotes_lote" en Supabase."""

    class Estado(models.TextChoices):
        """Mismos valores que el tipo EstadoLote de la app móvil."""

        PLANIFICADO = "planificado", "Planificado"
        EN_TRANSITO = "en_transito", "En tránsito"
        RECIBIDO = "recibido", "Recibido"
        DISTRIBUIDO = "distribuido", "Distribuido"

    # UUID: el identificador no es un número secuencial que se pueda adivinar.
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    codigo = models.CharField(max_length=40)
    producto = models.CharField(max_length=120)
    origen = models.CharField(max_length=80)
    # PostgreSQL "integer" llega a 2.147.483.647: se limita a 2.000 millones de ovas.
    cantidad_total = models.PositiveIntegerField(validators=[MinValueValidator(1), MaxValueValidator(2_000_000_000)])
    precio_unitario = models.DecimalField(max_digits=10, decimal_places=4)
    fecha_importacion = models.DateField()
    fecha_llegada_estimada = models.DateField()
    estado = models.CharField(max_length=20, choices=Estado.choices, default=Estado.PLANIFICADO)
    doc_sanitaria = models.CharField(max_length=200, blank=True)
    # Semana 7: foto opcional. La base solo guarda la RUTA del archivo (carpeta media/).
    foto = models.ImageField(upload_to=ruta_foto, null=True, blank=True)
    creado_en = models.DateTimeField(auto_now_add=True)
    actualizado_en = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["fecha_llegada_estimada", "codigo"]
        constraints = [
            # Respaldo en la base: el código no se repite aunque cambien las mayúsculas.
            models.UniqueConstraint(Upper("codigo"), name="lote_codigo_unico_sin_mayusculas"),
        ]

    def __str__(self):
        return f"{self.codigo} · {self.producto}"
