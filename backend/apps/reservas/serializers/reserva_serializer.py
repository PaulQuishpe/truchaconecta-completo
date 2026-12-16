"""Traduce entre el JSON de la app (camelCase) y los datos de una reserva."""
import re
from datetime import date

from django.core.validators import validate_email
from django.core.exceptions import ValidationError as ErrorDjango
from rest_framework import serializers

from apps.reservas.models import Reserva


class ReservaEntradaSerializer(serializers.Serializer):
    """Valida la FORMA de lo que envía la app al crear o editar una reserva."""

    loteId = serializers.UUIDField(source="lote_id", required=False)
    cantidad = serializers.IntegerField(
        min_value=1, max_value=2_000_000_000,
        error_messages={"min_value": "La cantidad debe ser un entero mayor que 0.", "invalid": "La cantidad debe ser un entero mayor que 0."},
    )
    metodoPago = serializers.ChoiceField(source="metodo_pago", choices=Reserva.MetodoPago.choices, error_messages={"invalid_choice": "Elige un método de pago válido."})
    requiereFactura = serializers.BooleanField(source="requiere_factura", required=False, default=False)
    facturaNombre = serializers.CharField(source="factura_nombre", required=False, allow_blank=True, default="", max_length=150)
    facturaIdentificacion = serializers.CharField(source="factura_identificacion", required=False, allow_blank=True, default="", max_length=13)
    facturaEmail = serializers.CharField(source="factura_email", required=False, allow_blank=True, default="", max_length=254)
    ubicacionEntrega = serializers.CharField(
        source="ubicacion_entrega", min_length=10,
        error_messages={"min_length": "Escribe la dirección de entrega con al menos 10 caracteres.", "blank": "Escribe la dirección de entrega."},
    )
    # Semana 7: punto GPS de entrega (opcional; ambas o ninguna).
    latitud = serializers.FloatField(required=False, allow_null=True, default=None, min_value=-90, max_value=90,
                                     error_messages={"min_value": "La latitud debe estar entre -90 y 90.", "max_value": "La latitud debe estar entre -90 y 90."})
    longitud = serializers.FloatField(required=False, allow_null=True, default=None, min_value=-180, max_value=180,
                                      error_messages={"min_value": "La longitud debe estar entre -180 y 180.", "max_value": "La longitud debe estar entre -180 y 180."})
    # Solo al editar (el servicio decide qué puede cambiar cada rol).
    estado = serializers.ChoiceField(choices=Reserva.Estado.choices, required=False)
    fechaEntregaEstimada = serializers.CharField(source="fecha_entrega_estimada", required=False, allow_blank=True, allow_null=True)

    def validate_fechaEntregaEstimada(self, valor):
        if not valor:
            return None
        try:
            return date.fromisoformat(valor)
        except ValueError as error:
            raise serializers.ValidationError("La fecha de entrega debe tener el formato AAAA-MM-DD.") from error

    def validate(self, datos):
        errores = {}
        if self.context.get("creando") and not datos.get("lote_id"):
            errores["loteId"] = ["Falta el lote."]

        if datos.get("requiere_factura"):
            nombre = datos.get("factura_nombre", "").strip()
            identificacion = datos.get("factura_identificacion", "").strip()
            correo = datos.get("factura_email", "").strip().lower()
            if len(nombre) < 3:
                errores["facturaNombre"] = ["Escribe el nombre o razón social para la factura."]
            if not re.fullmatch(r"\d{10}(\d{3})?", identificacion):
                errores["facturaIdentificacion"] = ["Escribe una cédula (10 dígitos) o un RUC (13 dígitos)."]
            try:
                validate_email(correo)
            except ErrorDjango:
                errores["facturaEmail"] = ["Escribe un correo válido para enviar la factura."]
            datos.update(factura_nombre=nombre, factura_identificacion=identificacion, factura_email=correo)
        else:
            datos.update(factura_nombre="", factura_identificacion="", factura_email="")

        if (datos.get("latitud") is None) != (datos.get("longitud") is None):
            campo = "longitud" if datos.get("longitud") is None else "latitud"
            errores[campo] = ["Escribe la latitud y la longitud, o deja ambas vacías."]

        if errores:
            raise serializers.ValidationError(errores)
        datos["ubicacion_entrega"] = datos["ubicacion_entrega"].strip()
        return datos


class ReservaSerializer(serializers.ModelSerializer):
    """Respuesta: mismos nombres que la interfaz Reserva de la app."""

    usuarioId = serializers.CharField(source="usuario_id", read_only=True)
    loteId = serializers.CharField(source="lote_id", read_only=True)
    total = serializers.DecimalField(max_digits=14, decimal_places=2, coerce_to_string=False, read_only=True)
    metodoPago = serializers.CharField(source="metodo_pago")
    requiereFactura = serializers.BooleanField(source="requiere_factura")
    facturaNombre = serializers.CharField(source="factura_nombre")
    facturaIdentificacion = serializers.CharField(source="factura_identificacion")
    facturaEmail = serializers.CharField(source="factura_email")
    ubicacionEntrega = serializers.CharField(source="ubicacion_entrega")
    fechaEntregaEstimada = serializers.DateField(source="fecha_entrega_estimada", allow_null=True)
    comprobantePath = serializers.SerializerMethodField()
    loteCodigo = serializers.CharField(source="lote.codigo", read_only=True)
    producto = serializers.CharField(source="lote.producto", read_only=True)
    usuarioNombre = serializers.SerializerMethodField()
    negocio = serializers.SerializerMethodField()

    class Meta:
        model = Reserva
        fields = [
            "id", "usuarioId", "loteId", "cantidad", "total", "metodoPago", "requiereFactura",
            "facturaNombre", "facturaIdentificacion", "facturaEmail", "ubicacionEntrega", "latitud", "longitud",
            "fechaEntregaEstimada", "comprobantePath", "estado", "loteCodigo", "producto", "usuarioNombre", "negocio",
        ]
        read_only_fields = fields

    def get_comprobantePath(self, reserva) -> str | None:
        return reserva.comprobante or None

    def _perfil(self, reserva):
        return getattr(reserva.usuario, "perfil", None)

    def get_usuarioNombre(self, reserva) -> str:
        perfil = self._perfil(reserva)
        return perfil.nombre if perfil else reserva.usuario.get_username()

    def get_negocio(self, reserva) -> str:
        perfil = self._perfil(reserva)
        return perfil.negocio if perfil else ""


class ComprobanteSerializer(serializers.Serializer):
    """Paso 1: la imagen del comprobante en base64 (JPG, PNG o WEBP; máximo 5 MB)."""

    reservaId = serializers.UUIDField()
    base64 = serializers.CharField()
    tipo = serializers.CharField(required=False)


class RutaComprobanteSerializer(serializers.Serializer):
    """Paso 2: la ruta que devolvió el paso 1."""

    ruta = serializers.CharField()
