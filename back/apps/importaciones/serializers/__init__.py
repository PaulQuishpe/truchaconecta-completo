"""JSON de la app (camelCase) <-> datos de una importación."""
from decimal import Decimal

from rest_framework import serializers

from apps.importaciones.models import Importacion


class DocumentoSerializer(serializers.Serializer):
    id = serializers.UUIDField(read_only=True)
    nombre = serializers.CharField(read_only=True)
    tipo = serializers.CharField(read_only=True)
    tamano = serializers.IntegerField(read_only=True)
    creadoEn = serializers.DateTimeField(source="creado_en", read_only=True)


class ImportacionSerializer(serializers.ModelSerializer):
    fechaLlegada = serializers.DateField(source="fecha_llegada", error_messages={"invalid": "Usa el formato AAAA-MM-DD."})
    cantidadOvas = serializers.IntegerField(
        source="cantidad_ovas", min_value=1, max_value=2_000_000_000,
        error_messages={"min_value": "La cantidad de ovas debe ser mayor que 0.", "invalid": "Escribe un número entero."},
    )
    alevinesObtenidos = serializers.IntegerField(source="alevines_obtenidos", min_value=0, required=False, allow_null=True)
    costo = serializers.DecimalField(
        max_digits=12, decimal_places=2, min_value=Decimal("0"), coerce_to_string=False,
        error_messages={"invalid": "Escribe el costo en dólares (por ejemplo 6750.00)."},
    )
    # Cifras calculadas
    mortalidad = serializers.IntegerField(read_only=True, allow_null=True)
    mortalidadPorcentaje = serializers.FloatField(source="mortalidad_porcentaje", read_only=True, allow_null=True)
    numVentas = serializers.IntegerField(source="num_ventas", read_only=True)
    aLaVenta = serializers.IntegerField(source="a_la_venta", read_only=True)
    sinAsignar = serializers.SerializerMethodField()
    reservados = serializers.IntegerField(read_only=True)
    vendido = serializers.DecimalField(max_digits=14, decimal_places=2, read_only=True, coerce_to_string=False)
    cobrado = serializers.DecimalField(max_digits=14, decimal_places=2, read_only=True, coerce_to_string=False)
    documentos = DocumentoSerializer(many=True, read_only=True)

    class Meta:
        model = Importacion
        fields = [
            "id", "codigo", "pais", "proveedor", "fechaLlegada", "cantidadOvas", "alevinesObtenidos", "costo",
            "certificado", "mortalidad", "mortalidadPorcentaje", "numVentas", "aLaVenta", "sinAsignar",
            "reservados", "vendido", "cobrado", "documentos",
        ]
        read_only_fields = ["id", "codigo"]
        extra_kwargs = {
            "pais": {"error_messages": {"blank": "Escribe el país de origen."}},
            "proveedor": {"error_messages": {"blank": "Escribe el proveedor."}},
        }

    def get_sinAsignar(self, importacion) -> int:
        return max(0, importacion.capacidad_venta - (getattr(importacion, "a_la_venta", 0) or 0))

    def validate_pais(self, valor):
        return valor.strip()

    def validate_proveedor(self, valor):
        return valor.strip()


class SubirDocumentoSerializer(serializers.Serializer):
    nombre = serializers.CharField(max_length=120, required=False, allow_blank=True)
    base64 = serializers.CharField()


class VentaDeImportacionSerializer(serializers.Serializer):
    id = serializers.UUIDField()
    codigo = serializers.CharField()
    talla = serializers.CharField()
    cantidadTotal = serializers.IntegerField(source="cantidad_total")
    reservado = serializers.IntegerField()
    estado = serializers.CharField()
    fechaEntrega = serializers.DateField(source="fecha_entrega")
