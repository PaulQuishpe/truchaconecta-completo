"""Rutas de avisos (/api/avisos/)."""
from django.urls import path

from apps.avisos.controllers import (
    ControladorAvisos,
    ControladorDispositivos,
    ControladorLeerTodos,
    ControladorLeido,
    ControladorRecordatorios,
)

urlpatterns = [
    path("", ControladorAvisos.as_view(), name="avisos"),
    path("leer-todos/", ControladorLeerTodos.as_view(), name="avisos-leer-todos"),
    path("dispositivos/", ControladorDispositivos.as_view(), name="avisos-dispositivos"),
    path("recordatorios/", ControladorRecordatorios.as_view(), name="avisos-recordatorios"),
    path("<int:aviso_id>/leido/", ControladorLeido.as_view(), name="avisos-leido"),
]
