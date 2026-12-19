"""Traduce entre el JSON de la app (camelCase) y el modelo Lote (snake_case).

"source" conecta cada nombre del JSON con su columna: cantidadTotal -> cantidad_total.
Así la app móvil no cambia sus tipos.
"""
from decimal import Decimal

from django.conf import settings
from rest_framework import serializers

from apps.lotes.models import Lote
from apps.nucleo.imagenes import detectar_formato


class LoteSerializer(serializers.ModelSerializer):
    cantidadTotal = serializers.IntegerField(
        source="cantidad_total",
        min_value=1,
        max_value=2_000_000_000,
        error_messages={
            "min_value": "La cantidad debe ser un entero mayor que 0.",
            "max_value": "La cantidad no puede superar 2.000.000.000 ovas.",
            "invalid": "La cantidad debe ser un entero mayor que 0.",
        },
    )
    # coerce_to_string=False: viaja como número (0.045), no como texto ("0.0450").
    precioUnitario = serializers.DecimalField(
        source="precio_unitario", max_digits=10, decimal_places=4, coerce_to_string=False, min_value=Decimal("0.0001"),
        error_messages={"min_value": "El precio debe ser un número mayor que 0.", "invalid": "El precio debe ser un número mayor que 0."},
    )
    fechaImportacion = serializers.DateField(source="fecha_importacion", error_messages={"invalid": "Usa el formato AAAA-MM-DD."})
    fechaLlegadaEstimada = serializers.DateField(source="fecha_llegada_estimada", error_messages={"invalid": "Usa el formato AAAA-MM-DD."})
    docSanitaria = serializers.CharField(source="doc_sanitaria", required=False, allow_blank=True, max_length=200)
    # Calculado por la base: lo que queda sin reservar.
    disponible = serializers.IntegerField(read_only=True)
    # Solo lectura: la foto se sube por /lotes/<id>/foto/. Se devuelve como URL completa o null.
    foto = serializers.ImageField(read_only=True)

    class Meta:
        model = Lote
        fields = [
            "id", "codigo", "producto", "origen", "cantidadTotal", "precioUnitario",
            "fechaImportacion", "fechaLlegadaEstimada", "estado", "docSanitaria", "disponible", "foto",
        ]
        read_only_fields = ["id"]
        extra_kwargs = {
            "codigo": {"validators": []},  # La unicidad la decide el servicio (409), no el serializador.
            "producto": {"error_messages": {"blank": "Escribe el producto."}},
            "origen": {"error_messages": {"blank": "Escribe el origen del lote."}},
        }

    def validate_codigo(self, valor):
        valor = valor.strip().upper()
        if len(valor) < 3:
            raise serializers.ValidationError("El código debe tener al menos 3 caracteres.")
        return valor

    def validate(self, datos):
        # En PATCH puede llegar solo una fecha: se compara con la que ya tiene el lote.
        importacion = datos.get("fecha_importacion", getattr(self.instance, "fecha_importacion", None))
        llegada = datos.get("fecha_llegada_estimada", getattr(self.instance, "fecha_llegada_estimada", None))
        if importacion and llegada and llegada < importacion:
            raise serializers.ValidationError({"fechaLlegadaEstimada": ["La llegada estimada no puede ser antes de la importación."]})
        return datos


def _validar_peso(archivo):
    if archivo.size > settings.FOTO_MAX_BYTES:
        raise serializers.ValidationError(f"La foto no puede superar {settings.FOTO_MAX_BYTES // (1024 * 1024)} MB.")


class FotoSerializer(serializers.Serializer):
    """Foto enviada como multipart/form-data (campo "foto")."""

    foto = serializers.ImageField()

    def validate_foto(self, archivo):
        _validar_peso(archivo)
        # El tipo se decide leyendo el CONTENIDO del archivo, no el nombre ni lo que diga el celular.
        posicion = archivo.tell()
        archivo.seek(0)
        formato = detectar_formato(archivo.read())
        archivo.seek(posicion)
        if formato not in ("JPEG", "PNG"):
            raise serializers.ValidationError("Solo se aceptan fotos JPG o PNG.")
        return archivo


class FotoBase64Serializer(serializers.Serializer):
    """Foto enviada como JSON { base64, tipo } (lo que usa la app: funciona en todos los Android)."""

    base64 = serializers.CharField(help_text="Contenido de la imagen en base64")
    tipo = serializers.CharField(required=False, help_text="image/jpeg o image/png (informativo)")
