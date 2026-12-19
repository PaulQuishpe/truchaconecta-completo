"""Capa de modelos: avisos para los criaderos y los celulares que reciben notificaciones push."""
from django.conf import settings
from django.db import models

from apps.lotes.models import Lote


class Aviso(models.Model):
    """Un mensaje en la bandeja de avisos de un usuario (también se manda como push)."""

    class Tipo(models.TextChoices):
        NUEVA_VENTA = "nueva_venta", "Nueva venta de alevines"
        CONFIRMAR = "confirmar", "Confirma tu reserva"
        RESERVA = "reserva", "Cambio en tu reserva"

    usuario = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="avisos")
    tipo = models.CharField(max_length=20, choices=Tipo.choices)
    titulo = models.CharField(max_length=120)
    cuerpo = models.CharField(max_length=400)
    # Venta relacionada: al tocar el aviso la app abre esa venta o la reserva.
    lote = models.ForeignKey(Lote, on_delete=models.CASCADE, null=True, blank=True, related_name="avisos")
    leido = models.BooleanField(default=False)
    creado_en = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-creado_en"]

    def __str__(self):
        return f"{self.usuario} · {self.titulo}"


class DispositivoPush(models.Model):
    """Token de Expo de un celular (ExponentPushToken[...]). Un usuario puede tener varios."""

    usuario = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="dispositivos")
    token = models.CharField(max_length=200, unique=True)
    creado_en = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.usuario} · {self.token[:24]}…"
