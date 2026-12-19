"""Controladores de lotes: leen la petición, validan con el serializador, piden el trabajo al
servicio y responden. Sin token: 401. Negociante: solo consulta (403 al escribir).
"""
from django.conf import settings
from drf_spectacular.types import OpenApiTypes
from drf_spectacular.utils import OpenApiParameter, extend_schema
from rest_framework import status
from rest_framework.exceptions import ValidationError
from rest_framework.generics import GenericAPIView
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from apps.cuentas.permisos import EsAdministradorOSoloLectura
from apps.lotes.contenedor import construir_servicio_lotes
from apps.lotes.serializers import FotoBase64Serializer, FotoSerializer, LoteSerializer
from apps.nucleo.actor import actor_de
from apps.nucleo.imagenes import ImagenInvalida, imagen_desde_base64


class ControladorBaseLotes(GenericAPIView):
    permission_classes = [IsAuthenticated, EsAdministradorOSoloLectura]
    serializer_class = LoteSerializer
    fabrica_servicio = staticmethod(construir_servicio_lotes)

    @property
    def servicio(self):
        return self.fabrica_servicio()

    def validar(self, parcial=False, instancia=None):
        serializador = self.get_serializer(instancia, data=self.request.data, partial=parcial)
        serializador.is_valid(raise_exception=True)
        return serializador.validated_data


class ControladorColeccionLotes(ControladorBaseLotes):
    @extend_schema(
        parameters=[
            OpenApiParameter("search", OpenApiTypes.STR, description="Busca en código, producto, talla y país."),
            OpenApiParameter("estado", OpenApiTypes.STR, description="abierta o cerrada (los criaderos solo ven abiertas)."),
            OpenApiParameter("page", OpenApiTypes.INT, description="Número de página (20 por página). Sin page: arreglo completo."),
        ],
        operation_id="lotes_listar",
        tags=["Ventas de alevines"],
    )
    def get(self, request):
        """READ: con ?page devuelve {count, next, previous, results} de 20 en 20; sin page, el arreglo."""
        lotes = self.servicio.listar(
            texto=request.query_params.get("search"),
            estado=request.query_params.get("estado"),
            solo_abiertas=not actor_de(request.user).es_admin,
        )
        if "page" not in request.query_params:
            return Response(self.get_serializer(lotes, many=True).data)
        pagina = self.paginate_queryset(lotes)
        return self.get_paginated_response(self.get_serializer(pagina, many=True).data)

    @extend_schema(tags=["Ventas de alevines"])
    def post(self, request):
        """Publica una venta (solo administrador): 201 y aviso a los criaderos; 409 si el código ya existe."""
        lote = self.servicio.crear(self.validar())
        return Response(self.get_serializer(lote).data, status=status.HTTP_201_CREATED)


@extend_schema(tags=["Ventas de alevines"])
class ControladorLote(ControladorBaseLotes):
    def get(self, request, lote_id):
        return Response(self.get_serializer(self.servicio.obtener(lote_id)).data)

    def put(self, request, lote_id):
        return self._actualizar(lote_id, parcial=False)

    def patch(self, request, lote_id):
        return self._actualizar(lote_id, parcial=True)

    def delete(self, request, lote_id):
        self.servicio.eliminar(lote_id)
        return Response(status=status.HTTP_204_NO_CONTENT)

    def _actualizar(self, lote_id, parcial):
        actual = self.servicio.obtener(lote_id)  # 404 antes de validar
        lote = self.servicio.actualizar(lote_id, self.validar(parcial, actual))
        return Response(self.get_serializer(lote).data)


@extend_schema(
    request={"multipart/form-data": FotoSerializer, "application/json": FotoBase64Serializer},
    responses=LoteSerializer,
    tags=["Ventas de alevines"],
)
class ControladorFotoLote(ControladorBaseLotes):
    """POST /api/lotes/<id>/foto/ -> sube la foto del lote (JPG/PNG, máximo 2 MB).

    Acepta multipart/form-data (campo "foto") o JSON {base64}. La app usa base64 porque en algunos
    Android el envío multipart falla sin dar error.
    """

    serializer_class = FotoSerializer
    parser_classes = [JSONParser, MultiPartParser, FormParser]

    def post(self, request, lote_id):
        # 1. El lote debe existir ANTES de procesar el archivo (404).
        self.servicio.obtener(lote_id)
        # 2. Validar la foto: imagen real, JPG/PNG, máximo 2 MB (si falla -> 400 en el campo "foto").
        if "foto" in request.FILES:
            archivo = self.validar()["foto"]
        else:
            datos = FotoBase64Serializer(data=request.data)
            if not datos.is_valid():
                raise ValidationError({"foto": ["Envía la imagen en el campo «foto» o como base64."]})
            try:
                archivo = imagen_desde_base64(datos.validated_data["base64"], settings.FOTO_MAX_BYTES, ("JPEG", "PNG"))
            except ImagenInvalida as error:
                raise ValidationError({"foto": [str(error).replace("imágenes", "fotos").replace("La imagen", "La foto")]})
        # 3. Guardar y responder con el lote (incluye la URL completa de la foto).
        lote = self.servicio.subir_foto(lote_id, archivo)
        return Response(LoteSerializer(lote, context=self.get_serializer_context()).data)
