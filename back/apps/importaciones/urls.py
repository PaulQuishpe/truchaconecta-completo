"""Rutas de importaciones (/api/importaciones/), solo administrador."""
from django.urls import path

from apps.importaciones.controllers import (
    ControladorDocumento,
    ControladorDocumentos,
    ControladorImportacion,
    ControladorImportaciones,
    ControladorVentasDeImportacion,
)

urlpatterns = [
    path("", ControladorImportaciones.as_view(), name="importaciones"),
    path("<uuid:importacion_id>/", ControladorImportacion.as_view(), name="importacion"),
    path("<uuid:importacion_id>/ventas/", ControladorVentasDeImportacion.as_view(), name="importacion-ventas"),
    path("<uuid:importacion_id>/documentos/", ControladorDocumentos.as_view(), name="importacion-documentos"),
    path("<uuid:importacion_id>/documentos/<uuid:documento_id>/", ControladorDocumento.as_view(), name="importacion-documento"),
]
