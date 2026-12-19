"""Controladores de reservas y comprobantes (delgados: validar, delegar, responder)."""
import mimetypes

from django.conf import settings
from django.http import FileResponse
from django.urls import reverse
from drf_spectacular.types import OpenApiTypes
from drf_spectacular.utils import OpenApiParameter, extend_schema, inline_serializer
from rest_framework import serializers, status
from rest_framework.exceptions import ValidationError
from rest_framework.generics import GenericAPIView
from rest_framework.permissions import AllowAny
from rest_framework.response import Response

from apps.nucleo.actor import actor_de
from apps.nucleo.imagenes import ImagenInvalida, imagen_desde_base64
from apps.reservas.contenedor import construir_servicio_reservas
from apps.reservas.serializers import (
    ComprobanteSerializer,
    ReservaEntradaSerializer,
    ReservaSerializer,
    RutaComprobanteSerializer,
)


class ControladorBaseReservas(GenericAPIView):
    serializer_class = ReservaSerializer
    fabrica_servicio = staticmethod(construir_servicio_reservas)
    # Las reservas se listan completas (pocas por negociante): sin paginación.
    pagination_class = None

    @property
    def servicio(self):
        return self.fabrica_servicio()

    @property
    def actor(self):
        return actor_de(self.request.user)

    def validar_entrada(self, creando=False):
        entrada = ReservaEntradaSerializer(data=self.request.data, context={"creando": creando})
        entrada.is_valid(raise_exception=True)
        return entrada.validated_data

    def responder(self, reserva, codigo=status.HTTP_200_OK):
        return Response(ReservaSerializer(reserva).data, status=codigo)


class ControladorColeccionReservas(ControladorBaseReservas):
    @extend_schema(tags=["Reservas"], responses=ReservaSerializer(many=True))
    def get(self, request):
        """Mis reservas (el administrador ve todas)."""
        return Response(ReservaSerializer(self.servicio.listar(self.actor), many=True).data)

    @extend_schema(tags=["Reservas"], request=ReservaEntradaSerializer, responses={201: ReservaSerializer})
    def post(self, request):
        """Crear reserva: el dueño es el usuario del token; el total lo calcula el servidor."""
        reserva = self.servicio.crear(self.actor, self.validar_entrada(creando=True))
        return self.responder(reserva, status.HTTP_201_CREATED)


@extend_schema(tags=["Reservas"])
class ControladorReserva(ControladorBaseReservas):
    def get(self, request, reserva_id):
        """Ver una reserva (la de otro negociante responde 404)."""
        return self.responder(self.servicio.obtener(self.actor, reserva_id))

    @extend_schema(request=ReservaEntradaSerializer, responses=ReservaSerializer)
    def put(self, request, reserva_id):
        return self.responder(self.servicio.actualizar(self.actor, reserva_id, self.validar_entrada()))

    def delete(self, request, reserva_id):
        self.servicio.eliminar(self.actor, reserva_id)
        return Response(status=status.HTTP_204_NO_CONTENT)


@extend_schema(tags=["Comprobantes"], request=RutaComprobanteSerializer, responses=ReservaSerializer)
class ControladorVincularComprobante(ControladorBaseReservas):
    """PATCH /api/reservas/<id>/comprobante/ {ruta} -> paso 2: asocia el comprobante subido."""

    serializer_class = RutaComprobanteSerializer

    def patch(self, request, reserva_id):
        return self.responder(self.servicio.vincular_comprobante(self.actor, reserva_id, request.data.get("ruta")))


@extend_schema(
    tags=["Comprobantes"],
    request=ComprobanteSerializer,
    responses={201: inline_serializer("RutaComprobante", {"ruta": serializers.CharField()})},
)
class ControladorComprobantes(ControladorBaseReservas):
    """POST /api/comprobantes/ {reservaId, base64, tipo} -> paso 1: guarda la imagen y devuelve su ruta."""

    serializer_class = ComprobanteSerializer

    def post(self, request):
        datos = ComprobanteSerializer(data=request.data)
        datos.is_valid(raise_exception=True)
        try:
            archivo = imagen_desde_base64(
                datos.validated_data["base64"], settings.COMPROBANTE_MAX_BYTES, ("JPEG", "PNG", "WEBP"), "comprobante"
            )
        except ImagenInvalida as error:
            raise ValidationError({"comprobante": [str(error)]})
        ruta = self.servicio.subir_comprobante(self.actor, datos.validated_data["reservaId"], archivo)
        return Response({"ruta": ruta}, status=status.HTTP_201_CREATED)


@extend_schema(
    tags=["Comprobantes"],
    parameters=[OpenApiParameter("ruta", OpenApiTypes.STR, required=True)],
    responses=inline_serializer("UrlComprobante", {"url": serializers.CharField()}),
)
class ControladorUrlComprobante(ControladorBaseReservas):
    """GET /api/comprobantes/url/?ruta=... -> enlace temporal (1 h) para ver el comprobante."""

    def get(self, request):
        ruta = request.query_params.get("ruta", "")
        if not ruta:
            raise ValidationError({"ruta": ["Falta la ruta del comprobante."]})
        token = self.servicio.firmar_comprobante(self.actor, ruta)
        url = request.build_absolute_uri(reverse("comprobante-archivo", args=[token]))
        return Response({"url": url})


@extend_schema(tags=["Comprobantes"], responses={(200, "image/*"): OpenApiTypes.BINARY})
class ControladorArchivoComprobante(ControladorBaseReservas):
    """GET /api/comprobantes/archivo/<token>/ -> la imagen. Sin cabecera de sesión: lo protege el
    código firmado (así el componente <Image> de la app puede cargarlo)."""

    permission_classes = [AllowAny]
    authentication_classes = []

    def get(self, request, token):
        ruta = self.servicio.archivo_comprobante(token)
        tipo = mimetypes.guess_type(str(ruta))[0] or "application/octet-stream"
        return FileResponse(open(ruta, "rb"), content_type=tipo)
