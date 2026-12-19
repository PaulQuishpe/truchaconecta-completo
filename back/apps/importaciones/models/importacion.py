"""Capa de modelos: una IMPORTACIÓN de ovas (solo la ve el administrador).

De una importación salen una o varias VENTAS DE ALEVINES (apps.lotes). Queda como historial:
país, proveedor, fecha de llegada, ovas, costo, certificado y documentos.
"""
import os
import uuid
from decimal import Decimal

from django.core.validators import MinValueValidator
from django.db import models


class Importacion(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    # Lo genera el servidor: IMP-<año>-<número> (ej. IMP-2026-04).
    codigo = models.CharField(max_length=20, unique=True)
    pais = models.CharField(max_length=60)
    proveedor = models.CharField(max_length=120)
    fecha_llegada = models.DateField()
    cantidad_ovas = models.PositiveIntegerField(validators=[MinValueValidator(1)])
    # Alevines que sobrevivieron (lo escribe el admin cuando eclosionan). Vacío = aún no se sabe.
    alevines_obtenidos = models.PositiveIntegerField(null=True, blank=True)
    costo = models.DecimalField(max_digits=12, decimal_places=2, validators=[MinValueValidator(Decimal("0"))])
    certificado = models.CharField(max_length=120, blank=True)
    creado_en = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-fecha_llegada", "-creado_en"]

    @property
    def mortalidad(self):
        """Ovas que no llegaron a alevín (None si aún no se registran los alevines obtenidos)."""
        if self.alevines_obtenidos is None:
            return None
        return max(0, self.cantidad_ovas - self.alevines_obtenidos)

    @property
    def mortalidad_porcentaje(self):
        if self.mortalidad is None:
            return None
        return round(self.mortalidad * 100 / self.cantidad_ovas, 1)

    @property
    def capacidad_venta(self):
        """Máximo de alevines que se pueden poner a la venta con esta importación."""
        return self.alevines_obtenidos if self.alevines_obtenidos is not None else self.cantidad_ovas

    def __str__(self):
        return f"{self.codigo} · {self.pais} · {self.proveedor}"


def ruta_documento(instancia, nombre_archivo):
    # Nunca se usa el nombre que envía el celular para la ruta (evita "../").
    extension = os.path.splitext(nombre_archivo)[1].lower() or ".pdf"
    return f"{instancia.importacion_id}/{uuid.uuid4().hex}{extension}"


class DocumentoImportacion(models.Model):
    """Certificado, factura u otro papel de la importación (PDF o foto). Carpeta PRIVADA."""

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    importacion = models.ForeignKey(Importacion, on_delete=models.CASCADE, related_name="documentos")
    nombre = models.CharField(max_length=120)
    ruta = models.CharField(max_length=255)
    tipo = models.CharField(max_length=40)
    tamano = models.PositiveIntegerField()
    creado_en = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["creado_en"]

    def __str__(self):
        return self.nombre
