from rest_framework import serializers

from apps.avisos.models import Aviso


class AvisoSerializer(serializers.ModelSerializer):
    loteId = serializers.UUIDField(source="lote_id", read_only=True, allow_null=True)
    creadoEn = serializers.DateTimeField(source="creado_en", read_only=True)

    class Meta:
        model = Aviso
        fields = ["id", "tipo", "titulo", "cuerpo", "loteId", "leido", "creadoEn"]
        read_only_fields = fields


class DispositivoSerializer(serializers.Serializer):
    token = serializers.RegexField(
        r"^(ExponentPushToken|ExpoPushToken)\[[^\]]{10,}\]$",
        max_length=200,
        error_messages={"invalid": "El token de notificaciones no es válido."},
    )
