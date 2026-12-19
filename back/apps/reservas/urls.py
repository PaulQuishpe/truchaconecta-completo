"""Rutas de reservas (/api/reservas/), comprobantes (/api/comprobantes/) e historial (/api/historial/)."""
from django.urls import path

from apps.reservas.controllers import (
    ControladorArchivoComprobante,
    ControladorColeccionReservas,
    ControladorComprobantes,
    ControladorConfirmar,
    ControladorCriaderos,
    ControladorEntregas,
    ControladorHistorialCompras,
    ControladorHistorialVentas,
    ControladorPagos,
    ControladorReserva,
    ControladorUrlComprobante,
    ControladorVincularComprobante,
)

urlpatterns_reservas = [
    path("", ControladorColeccionReservas.as_view(), name="reservas-coleccion"),
    path("entregas/<uuid:lote_id>/", ControladorEntregas.as_view(), name="reservas-entregas"),
    path("<uuid:reserva_id>/", ControladorReserva.as_view(), name="reservas-detalle"),
    path("<uuid:reserva_id>/confirmar/", ControladorConfirmar.as_view(), name="reservas-confirmar"),
    path("<uuid:reserva_id>/pagos/", ControladorPagos.as_view(), name="reservas-pagos"),
    path("<uuid:reserva_id>/comprobante/", ControladorVincularComprobante.as_view(), name="reservas-comprobante"),
]

urlpatterns_comprobantes = [
    path("", ControladorComprobantes.as_view(), name="comprobantes"),
    path("url/", ControladorUrlComprobante.as_view(), name="comprobante-url"),
    path("archivo/<str:token>/", ControladorArchivoComprobante.as_view(), name="comprobante-archivo"),
]

urlpatterns_historial = [
    path("compras/", ControladorHistorialCompras.as_view(), name="historial-compras"),
    path("ventas/", ControladorHistorialVentas.as_view(), name="historial-ventas"),
    path("criaderos/", ControladorCriaderos.as_view(), name="historial-criaderos"),
]
