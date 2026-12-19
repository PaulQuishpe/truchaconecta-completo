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
    ConfirmarSerializer,
    CriaderoSerializer,
    FilaEntregaSerializer,
    HistorialComprasSerializer,
    HistorialVentasSerializer,
    PagoSerializer,
    ReservaCrearSerializer,
    ReservaModificarSerializer,
    ReservaSerializer,
    RutaComprobanteSerializer,
)
from apps.reservas.serializers.reserva_serializer import leer_fecha


class ControladorBaseReservas(GenericAPIView):
    serializer_class = ReservaSerializer
    fabrica_servicio = staticmethod(construir_servicio_reservas)
    # Las reservas se listan completas (pocas por criadero): sin paginación.
    pagination_class = None

    @property
    def servicio(self):
        return self.fabrica_servicio()

    @property
    def actor(self):
        return actor_de(self.request.user)

    def validar(self, clase):
        entrada = clase(data=self.request.data)
        entrada.is_valid(raise_exception=True)
        return entrada.validated_data

    def responder(self, reserva, codigo=status.HTTP_200_OK):
        return Response(ReservaSerializer(reserva).data, status=codigo)


class ControladorColeccionReservas(ControladorBaseReservas):
    @extend_schema(tags=["Reservas"], responses=ReservaSerializer(many=True),
                   parameters=[OpenApiParameter("venta", OpenApiTypes.UUID, description="Solo las de esa venta (administrador).")])
    def get(self, request):
        """Mis reservas con su prioridad (el administrador ve todas)."""
        venta = request.query_params.get("venta") or None
        return Response(ReservaSerializer(self.servicio.listar(self.actor, venta), many=True).data)

    @extend_schema(tags=["Reservas"], request=ReservaCrearSerializer, responses={201: ReservaSerializer})
    def post(self, request):
        """1. Reservar: aparta los alevines al instante. El total lo calcula el servidor."""
        return self.responder(self.servicio.crear(self.actor, self.validar(ReservaCrearSerializer)), status.HTTP_201_CREATED)


@extend_schema(tags=["Reservas"])
class ControladorReserva(ControladorBaseReservas):
    def get(self, request, reserva_id):
        """Ver una reserva (la de otro criadero responde 404)."""
        return self.responder(self.servicio.obtener(self.actor, reserva_id))

    @extend_schema(request=ReservaModificarSerializer, responses=ReservaSerializer)
    def patch(self, request, reserva_id):
        """2. Criadero: cambiar cantidad o cancelar (solo pendiente). Administrador: en camino / entregada."""
        return self.responder(self.servicio.modificar(self.actor, reserva_id, self.validar(ReservaModificarSerializer)))

    @extend_schema(request=ReservaModificarSerializer, responses=ReservaSerializer)
    def put(self, request, reserva_id):
        return self.patch(request, reserva_id)

    def delete(self, request, reserva_id):
        self.servicio.eliminar(self.actor, reserva_id)
        return Response(status=status.HTTP_204_NO_CONTENT)


@extend_schema(tags=["Reservas"], request=ConfirmarSerializer, responses=ReservaSerializer)
class ControladorConfirmar(ControladorBaseReservas):
    def post(self, request, reserva_id):
        """3. Confirmar fecha, forma de entrega y de pago (con transferencia/anticipo exige comprobante)."""
        return self.responder(self.servicio.confirmar(self.actor, reserva_id, self.validar(ConfirmarSerializer)))


@extend_schema(tags=["Reservas"], request=PagoSerializer, responses=ReservaSerializer)
class ControladorPagos(ControladorBaseReservas):
    def post(self, request, reserva_id):
        """5. (Administrador) Registra un pago recibido y avisa al criadero."""
        return self.responder(self.servicio.registrar_pago(self.actor, reserva_id, self.validar(PagoSerializer)["monto"]))


@extend_schema(tags=["Reservas"], responses=FilaEntregaSerializer(many=True))
class ControladorEntregas(ControladorBaseReservas):
    def get(self, request, lote_id):
        """(Administrador) Orden de entrega de una venta: prioridad y lo que recibe cada criadero."""
        lote, filas = self.servicio.entregas(self.actor, lote_id)
        return Response({"cantidadTotal": lote.cantidad_total, "filas": FilaEntregaSerializer(filas, many=True).data})


@extend_schema(tags=["Historial"], responses=HistorialComprasSerializer,
               parameters=[OpenApiParameter("anio", OpenApiTypes.INT)])
class ControladorHistorialCompras(ControladorBaseReservas):
    def get(self, request):
        """Historial de compras del criadero: entregas del año y totales."""
        anio = request.query_params.get("anio", "")
        return Response(HistorialComprasSerializer(self.servicio.historial_compras(self.actor, int(anio) if anio.isdigit() else None)).data)


@extend_schema(tags=["Historial"], responses=HistorialVentasSerializer, parameters=[
    OpenApiParameter("desde", OpenApiTypes.DATE), OpenApiParameter("hasta", OpenApiTypes.DATE),
    OpenApiParameter("criadero", OpenApiTypes.INT, description="Id del usuario del criadero"),
])
class ControladorHistorialVentas(ControladorBaseReservas):
    def get(self, request):
        """(Administrador) Historial de ventas con filtros por fecha y criadero."""
        q = request.query_params
        try:
            desde = leer_fecha(q.get("desde"))
            hasta = leer_fecha(q.get("hasta"))
        except Exception:
            raise ValidationError({"desde": ["Usa fechas con formato AAAA-MM-DD."]})
        criadero = int(q["criadero"]) if q.get("criadero", "").isdigit() else None
        return Response(HistorialVentasSerializer(self.servicio.historial_ventas(self.actor, desde, hasta, criadero)).data)


@extend_schema(tags=["Historial"], responses=CriaderoSerializer(many=True))
class ControladorCriaderos(ControladorBaseReservas):
    def get(self, request):
        """(Administrador) Criaderos registrados, para el filtro del historial."""
        return Response(CriaderoSerializer(self.servicio.criaderos(self.actor), many=True).data)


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
        archivo, ruta = self.servicio.archivo_comprobante(token)
        tipo = mimetypes.guess_type(str(ruta))[0] or "application/octet-stream"
        return FileResponse(archivo, content_type=tipo)
