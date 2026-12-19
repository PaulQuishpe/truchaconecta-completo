"""Rutas de reservas (/api/reservas/) y comprobantes (/api/comprobantes/)."""
from django.urls import path

from apps.reservas.controllers import (
    ControladorArchivoComprobante,
    ControladorColeccionReservas,
    ControladorComprobantes,
    ControladorReserva,
    ControladorUrlComprobante,
    ControladorVincularComprobante,
)

urlpatterns_reservas = [
    path("", ControladorColeccionReservas.as_view(), name="reservas-coleccion"),
    path("<uuid:reserva_id>/", ControladorReserva.as_view(), name="reservas-detalle"),
    path("<uuid:reserva_id>/comprobante/", ControladorVincularComprobante.as_view(), name="reservas-comprobante"),
]

urlpatterns_comprobantes = [
    path("", ControladorComprobantes.as_view(), name="comprobantes"),
    path("url/", ControladorUrlComprobante.as_view(), name="comprobante-url"),
    path("archivo/<str:token>/", ControladorArchivoComprobante.as_view(), name="comprobante-archivo"),
]
