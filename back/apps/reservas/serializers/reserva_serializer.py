"""Traduce entre el JSON de la app (camelCase) y los datos de una reserva."""
import re
from datetime import date

from django.core.exceptions import ValidationError as ErrorDjango
from django.core.validators import validate_email
from rest_framework import serializers

from apps.reservas.models import Reserva

MENSAJE_CANTIDAD = {"min_value": "La cantidad debe ser un entero mayor que 0.", "invalid": "La cantidad debe ser un entero mayor que 0."}


def leer_fecha(valor, mensaje="La fecha debe tener el formato AAAA-MM-DD."):
    if not valor:
        return None
    try:
        return date.fromisoformat(valor)
    except ValueError as error:
        raise serializers.ValidationError(mensaje) from error


class ReservaCrearSerializer(serializers.Serializer):
    """1. Reservar: solo la venta y cuántos alevines (lo demás se decide al confirmar)."""

    loteId = serializers.UUIDField(source="lote_id", error_messages={"required": "Falta la venta de alevines.", "invalid": "La venta no es válida."})
    cantidad = serializers.IntegerField(min_value=1, max_value=2_000_000_000, error_messages=MENSAJE_CANTIDAD)


class ReservaModificarSerializer(serializers.Serializer):
    """2. Cambiar cantidad o cancelar (criadero) · cambiar estado o fecha (administrador)."""

    cantidad = serializers.IntegerField(min_value=1, max_value=2_000_000_000, required=False, error_messages=MENSAJE_CANTIDAD)
    estado = serializers.ChoiceField(choices=Reserva.Estado.choices, required=False, error_messages={"invalid_choice": "Estado no válido."})
    fechaEntregaEstimada = serializers.CharField(source="fecha_entrega_estimada", required=False, allow_blank=True, allow_null=True)

    def validate_fechaEntregaEstimada(self, valor):
        return leer_fecha(valor)


class ConfirmarSerializer(serializers.Serializer):
    """3. Confirmar (15 días antes): fecha, forma de entrega y forma de pago."""

    fechaEntrega = serializers.CharField(source="fecha_entrega_estimada", required=False, allow_blank=True)
    formaEntrega = serializers.ChoiceField(
        source="forma_entrega", choices=Reserva.FormaEntrega.choices,
        error_messages={"required": "Elige cómo recibes los alevines.", "invalid_choice": "Elige cómo recibes los alevines."},
    )
    metodoPago = serializers.ChoiceField(
        source="metodo_pago", choices=Reserva.MetodoPago.choices,
        error_messages={"required": "Elige cómo vas a pagar.", "invalid_choice": "Elige cómo vas a pagar."},
    )
    ubicacionEntrega = serializers.CharField(source="ubicacion_entrega", required=False, allow_blank=True, max_length=500)
    latitud = serializers.FloatField(required=False, allow_null=True, default=None, min_value=-90, max_value=90,
                                     error_messages={"min_value": "La latitud debe estar entre -90 y 90.", "max_value": "La latitud debe estar entre -90 y 90."})
    longitud = serializers.FloatField(required=False, allow_null=True, default=None, min_value=-180, max_value=180,
                                      error_messages={"min_value": "La longitud debe estar entre -180 y 180.", "max_value": "La longitud debe estar entre -180 y 180."})
    requiereFactura = serializers.BooleanField(source="requiere_factura", required=False, default=False)
    facturaNombre = serializers.CharField(source="factura_nombre", required=False, allow_blank=True, default="", max_length=150)
    facturaIdentificacion = serializers.CharField(source="factura_identificacion", required=False, allow_blank=True, default="", max_length=13)
    facturaEmail = serializers.CharField(source="factura_email", required=False, allow_blank=True, default="", max_length=254)

    def validate_fechaEntrega(self, valor):
        return leer_fecha(valor, "La fecha de entrega debe tener el formato AAAA-MM-DD.")

    def validate(self, datos):
        errores = {}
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
        return datos


class PagoSerializer(serializers.Serializer):
    """5. El administrador registra un pago recibido (anticipo, saldo o total)."""

    monto = serializers.DecimalField(max_digits=14, decimal_places=2, error_messages={"invalid": "Escribe el monto en dólares (por ejemplo 375.00)."})


class ReservaSerializer(serializers.ModelSerializer):
    """Respuesta: mismos nombres que la interfaz Reserva de la app."""

    usuarioId = serializers.CharField(source="usuario_id", read_only=True)
    loteId = serializers.CharField(source="lote_id", read_only=True)
    loteCodigo = serializers.CharField(source="lote.codigo", read_only=True)
    producto = serializers.CharField(source="lote.producto", read_only=True)
    talla = serializers.CharField(source="lote.talla", read_only=True)
    precioUnitario = serializers.DecimalField(source="lote.precio_unitario", max_digits=10, decimal_places=4, coerce_to_string=False, read_only=True)
    fechaEntregaVenta = serializers.DateField(source="lote.fecha_entrega", read_only=True)
    fechaConfirmacion = serializers.DateField(source="lote.fecha_confirmacion", read_only=True)
    puntoRetiro = serializers.CharField(source="lote.punto_retiro", read_only=True)
    total = serializers.DecimalField(max_digits=14, decimal_places=2, coerce_to_string=False, read_only=True)
    montoPagado = serializers.DecimalField(source="monto_pagado", max_digits=14, decimal_places=2, coerce_to_string=False, read_only=True)
    saldo = serializers.DecimalField(max_digits=14, decimal_places=2, coerce_to_string=False, read_only=True)
    metodoPago = serializers.CharField(source="metodo_pago")
    formaEntrega = serializers.CharField(source="forma_entrega")
    requiereFactura = serializers.BooleanField(source="requiere_factura")
    facturaNombre = serializers.CharField(source="factura_nombre")
    facturaIdentificacion = serializers.CharField(source="factura_identificacion")
    facturaEmail = serializers.CharField(source="factura_email")
    ubicacionEntrega = serializers.CharField(source="ubicacion_entrega")
    fechaEntregaEstimada = serializers.DateField(source="fecha_entrega_estimada", allow_null=True)
    confirmadaEn = serializers.DateTimeField(source="confirmada_en", allow_null=True)
    entregadaEn = serializers.DateTimeField(source="entregada_en", allow_null=True)
    creadoEn = serializers.DateTimeField(source="creado_en")
    comprobantePath = serializers.SerializerMethodField()
    prioridad = serializers.SerializerMethodField()
    usuarioNombre = serializers.SerializerMethodField()
    negocio = serializers.SerializerMethodField()
    telefono = serializers.SerializerMethodField()

    class Meta:
        model = Reserva
        fields = [
            "id", "usuarioId", "loteId", "loteCodigo", "producto", "talla", "precioUnitario", "fechaEntregaVenta",
            "fechaConfirmacion", "puntoRetiro", "cantidad", "total", "montoPagado", "saldo", "metodoPago", "formaEntrega",
            "requiereFactura", "facturaNombre", "facturaIdentificacion", "facturaEmail", "ubicacionEntrega", "latitud",
            "longitud", "fechaEntregaEstimada", "confirmadaEn", "entregadaEn", "creadoEn", "comprobantePath", "estado",
            "prioridad", "usuarioNombre", "negocio", "telefono",
        ]
        read_only_fields = fields

    def get_comprobantePath(self, reserva) -> str | None:
        return reserva.comprobante or None

    def get_prioridad(self, reserva) -> int | None:
        return getattr(reserva, "prioridad", None)

    def _perfil(self, reserva):
        return getattr(reserva.usuario, "perfil", None)

    def get_usuarioNombre(self, reserva) -> str:
        perfil = self._perfil(reserva)
        return perfil.nombre if perfil else reserva.usuario.get_username()

    def get_negocio(self, reserva) -> str:
        perfil = self._perfil(reserva)
        return perfil.negocio if perfil else ""

    def get_telefono(self, reserva) -> str:
        """Para el botón «Llamar» del administrador. Un criadero solo ve sus propias reservas."""
        perfil = self._perfil(reserva)
        return perfil.telefono if perfil else ""


class FilaEntregaSerializer(serializers.Serializer):
    """Una fila del ORDEN DE ENTREGA de una venta (panel del administrador)."""

    prioridad = serializers.IntegerField()
    asignado = serializers.IntegerField()
    cobertura = serializers.CharField()
    reserva = ReservaSerializer()


class HistorialComprasSerializer(serializers.Serializer):
    anio = serializers.IntegerField()
    alevines = serializers.IntegerField()
    gastado = serializers.DecimalField(max_digits=14, decimal_places=2, coerce_to_string=False)
    compras = ReservaSerializer(many=True)


class VentaHistorialSerializer(serializers.Serializer):
    id = serializers.UUIDField()
    codigo = serializers.CharField()
    talla = serializers.CharField()
    estado = serializers.CharField()
    fechaEntrega = serializers.DateField(source="fecha_entrega")
    importacion = serializers.CharField()
    cantidadTotal = serializers.IntegerField(source="cantidad_total")
    vendidos = serializers.IntegerField()
    entregados = serializers.IntegerField()
    entregas = serializers.IntegerField()
    cobrado = serializers.DecimalField(max_digits=14, decimal_places=2, coerce_to_string=False)
    saldo = serializers.DecimalField(max_digits=14, decimal_places=2, coerce_to_string=False)
    mortalidadPorcentaje = serializers.FloatField(source="mortalidad_porcentaje", allow_null=True)


class HistorialVentasSerializer(serializers.Serializer):
    desde = serializers.DateField()
    hasta = serializers.DateField()
    vendidos = serializers.IntegerField()
    entregados = serializers.IntegerField()
    entregas = serializers.IntegerField()
    cobrado = serializers.DecimalField(max_digits=14, decimal_places=2, coerce_to_string=False)
    saldo = serializers.DecimalField(max_digits=14, decimal_places=2, coerce_to_string=False)
    ovasImportadas = serializers.IntegerField(source="ovas_importadas")
    mortalidadPorcentaje = serializers.FloatField(source="mortalidad_porcentaje", allow_null=True)
    ventas = VentaHistorialSerializer(many=True)


class CriaderoSerializer(serializers.Serializer):
    id = serializers.IntegerField(source="usuario_id")
    nombre = serializers.CharField()
    negocio = serializers.CharField()


class ComprobanteSerializer(serializers.Serializer):
    """Paso 1: la imagen del comprobante en base64 (JPG, PNG o WEBP; máximo 5 MB)."""

    reservaId = serializers.UUIDField()
    base64 = serializers.CharField()
    tipo = serializers.CharField(required=False)


class RutaComprobanteSerializer(serializers.Serializer):
    """Paso 2: la ruta que devolvió el paso 1."""

    ruta = serializers.CharField()
