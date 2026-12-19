"""Traduce entre el JSON de la app (camelCase) y el modelo Lote (snake_case).

"source" conecta cada nombre del JSON con su columna: cantidadTotal -> cantidad_total.
Así la app móvil no cambia sus tipos.
"""
from decimal import Decimal

from django.conf import settings
from rest_framework import serializers

from apps.lotes.models import Lote
from apps.nucleo.imagenes import detectar_formato


class ImportacionResumenSerializer(serializers.Serializer):
    """Lo que el criadero puede ver de la importación: origen y certificado (no el costo)."""

    id = serializers.UUIDField()
    codigo = serializers.CharField()
    pais = serializers.CharField()
    proveedor = serializers.CharField()
    certificado = serializers.CharField()


class LoteSerializer(serializers.ModelSerializer):
    """Una VENTA DE ALEVINES. En la app se llama "Venta"; la tabla sigue siendo lotes_lote."""

    # Al crear: de qué importación salen los alevines.
    importacionId = serializers.UUIDField(source="importacion_id", write_only=True, required=False)
    importacion = ImportacionResumenSerializer(read_only=True, allow_null=True)
    # Vacío = el servidor genera ALV-<año>-<número>.
    codigo = serializers.CharField(max_length=40, required=False, allow_blank=True)
    producto = serializers.CharField(max_length=120, required=False)
    talla = serializers.CharField(max_length=40, required=False, allow_blank=True)
    cantidadTotal = serializers.IntegerField(
        source="cantidad_total",
        min_value=1,
        max_value=2_000_000_000,
        error_messages={
            "min_value": "La cantidad debe ser un entero mayor que 0.",
            "max_value": "La cantidad no puede superar 2.000.000.000 alevines.",
            "invalid": "La cantidad debe ser un entero mayor que 0.",
        },
    )
    cantidadMinima = serializers.IntegerField(
        source="cantidad_minima", min_value=1, required=False,
        error_messages={"min_value": "El mínimo por reserva debe ser al menos 1.", "invalid": "Escribe un número entero."},
    )
    # coerce_to_string=False: viaja como número (0.15), no como texto ("0.1500").
    precioUnitario = serializers.DecimalField(
        source="precio_unitario", max_digits=10, decimal_places=4, coerce_to_string=False, min_value=Decimal("0.0001"),
        error_messages={"min_value": "El precio debe ser un número mayor que 0.", "invalid": "El precio debe ser un número mayor que 0."},
    )
    fechaEntrega = serializers.DateField(source="fecha_entrega", error_messages={"invalid": "Usa el formato AAAA-MM-DD."})
    # 15 días antes de la entrega: desde ese día se pide confirmar.
    fechaConfirmacion = serializers.DateField(source="fecha_confirmacion", read_only=True)
    puntoRetiro = serializers.CharField(source="punto_retiro", max_length=200, required=False, allow_blank=True)
    # Calculados por la base: lo reservado (sin canceladas) y lo que queda.
    reservado = serializers.IntegerField(read_only=True)
    disponible = serializers.IntegerField(read_only=True)
    # Solo lectura: la foto se sube por /lotes/<id>/foto/. Se devuelve como URL completa o null.
    foto = serializers.ImageField(read_only=True)

    class Meta:
        model = Lote
        fields = [
            "id", "codigo", "producto", "importacionId", "importacion", "talla", "cantidadTotal", "cantidadMinima",
            "precioUnitario", "fechaEntrega", "fechaConfirmacion", "puntoRetiro", "estado", "reservado", "disponible", "foto",
        ]
        read_only_fields = ["id"]
        extra_kwargs = {"estado": {"required": False}}

    def validate_codigo(self, valor):
        valor = valor.strip().upper()
        if valor and len(valor) < 3:
            raise serializers.ValidationError("El código debe tener al menos 3 caracteres.")
        return valor

    def validate_talla(self, valor):
        return valor.strip()

    def validate(self, datos):
        total = datos.get("cantidad_total", getattr(self.instance, "cantidad_total", None))
        minimo = datos.get("cantidad_minima", getattr(self.instance, "cantidad_minima", 1))
        if total is not None and minimo > total:
            raise serializers.ValidationError({"cantidadMinima": ["El mínimo por reserva no puede ser mayor que la cantidad a la venta."]})
        if self.instance is None and not datos.get("importacion_id"):
            raise serializers.ValidationError({"importacionId": ["Elige de qué importación salen los alevines."]})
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
