"""Controladores de importaciones: SOLO el administrador (los criaderos reciben 403)."""
import mimetypes

from django.http import FileResponse
from drf_spectacular.types import OpenApiTypes
from drf_spectacular.utils import OpenApiParameter, extend_schema
from rest_framework import status
from rest_framework.generics import GenericAPIView
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from apps.cuentas.permisos import EsAdministrador
from apps.importaciones.contenedor import construir_servicio_importaciones
from apps.importaciones.serializers import (
    DocumentoSerializer,
    ImportacionSerializer,
    SubirDocumentoSerializer,
    VentaDeImportacionSerializer,
)


class ControladorBaseImportaciones(GenericAPIView):
    permission_classes = [IsAuthenticated, EsAdministrador]
    serializer_class = ImportacionSerializer
    pagination_class = None
    fabrica_servicio = staticmethod(construir_servicio_importaciones)

    @property
    def servicio(self):
        return self.fabrica_servicio()

    def validar(self, parcial=False, instancia=None):
        datos = self.get_serializer(instancia, data=self.request.data, partial=parcial)
        datos.is_valid(raise_exception=True)
        return datos.validated_data


@extend_schema(tags=["Importaciones"])
class ControladorImportaciones(ControladorBaseImportaciones):
    @extend_schema(operation_id="importaciones_listar", parameters=[OpenApiParameter("anio", OpenApiTypes.INT), OpenApiParameter("pais", OpenApiTypes.STR)])
    def get(self, request):
        """Historial de importaciones con sus cifras (filtros por año y país)."""
        anio = request.query_params.get("anio")
        lista = self.servicio.listar(int(anio) if anio and anio.isdigit() else None, request.query_params.get("pais"))
        return Response(self.get_serializer(lista, many=True).data)

    def post(self, request):
        """Registra una importación (el código IMP-AAAA-NN se genera solo)."""
        return Response(self.get_serializer(self.servicio.crear(self.validar())).data, status=status.HTTP_201_CREATED)


@extend_schema(tags=["Importaciones"])
class ControladorImportacion(ControladorBaseImportaciones):
    def get(self, request, importacion_id):
        return Response(self.get_serializer(self.servicio.obtener(importacion_id)).data)

    def patch(self, request, importacion_id):
        """Actualiza datos, por ejemplo los ALEVINES OBTENIDOS cuando eclosionan (calcula la mortalidad)."""
        actual = self.servicio.obtener(importacion_id)
        return Response(self.get_serializer(self.servicio.actualizar(importacion_id, self.validar(True, actual))).data)

    def delete(self, request, importacion_id):
        self.servicio.eliminar(importacion_id)
        return Response(status=status.HTTP_204_NO_CONTENT)


@extend_schema(tags=["Importaciones"], responses=VentaDeImportacionSerializer(many=True))
class ControladorVentasDeImportacion(ControladorBaseImportaciones):
    def get(self, request, importacion_id):
        """Ventas de alevines que salieron de esta importación."""
        return Response(VentaDeImportacionSerializer(self.servicio.ventas(importacion_id), many=True).data)


@extend_schema(tags=["Importaciones"], request=SubirDocumentoSerializer, responses={201: DocumentoSerializer})
class ControladorDocumentos(ControladorBaseImportaciones):
    serializer_class = SubirDocumentoSerializer

    def post(self, request, importacion_id):
        """Adjunta un documento (PDF, JPG o PNG en base64, máximo 5 MB)."""
        datos = SubirDocumentoSerializer(data=request.data)
        datos.is_valid(raise_exception=True)
        documento = self.servicio.subir_documento(importacion_id, datos.validated_data.get("nombre"), datos.validated_data["base64"])
        return Response(DocumentoSerializer(documento).data, status=status.HTTP_201_CREATED)


@extend_schema(tags=["Importaciones"], responses={(200, "application/octet-stream"): OpenApiTypes.BINARY})
class ControladorDocumento(ControladorBaseImportaciones):
    def get(self, request, importacion_id, documento_id):
        """Descarga el documento (solo administrador)."""
        documento, archivo = self.servicio.documento(importacion_id, documento_id)
        tipo = documento.tipo or mimetypes.guess_type(documento.ruta)[0] or "application/octet-stream"
        extension = "." + documento.ruta.rsplit(".", 1)[-1] if "." in documento.ruta else ""
        nombre = documento.nombre if documento.nombre.lower().endswith(extension) else documento.nombre + extension
        return FileResponse(archivo, content_type=tipo, filename=nombre)

    def delete(self, request, importacion_id, documento_id):
        self.servicio.eliminar_documento(importacion_id, documento_id)
        return Response(status=status.HTTP_204_NO_CONTENT)
