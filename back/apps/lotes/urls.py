"""Rutas del módulo de lotes. Se montan bajo /api/lotes/."""
from django.urls import path

from apps.lotes.controllers import ControladorColeccionLotes, ControladorFotoLote, ControladorLote

urlpatterns = [
    path("", ControladorColeccionLotes.as_view(), name="lotes-coleccion"),
    # <uuid:...> solo acepta UUID válidos; cualquier otra cosa responde 404 sin llegar al código.
    path("<uuid:lote_id>/", ControladorLote.as_view(), name="lotes-detalle"),
    path("<uuid:lote_id>/foto/", ControladorFotoLote.as_view(), name="lotes-foto"),
]
