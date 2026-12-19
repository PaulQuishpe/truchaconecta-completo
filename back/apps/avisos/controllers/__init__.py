"""Controladores de avisos: bandeja del usuario y registro del celular para push."""
from drf_spectacular.utils import extend_schema
from rest_framework import status
from rest_framework.generics import GenericAPIView
from rest_framework.response import Response

from apps.avisos.contenedor import construir_servicio_avisos
from apps.avisos.serializers import AvisoSerializer, DispositivoSerializer
from apps.nucleo.actor import actor_de


class ControladorBaseAvisos(GenericAPIView):
    serializer_class = AvisoSerializer
    pagination_class = None
    fabrica_servicio = staticmethod(construir_servicio_avisos)

    @property
    def servicio(self):
        return self.fabrica_servicio()

    @property
    def actor(self):
        return actor_de(self.request.user)


@extend_schema(tags=["Avisos"])
class ControladorAvisos(ControladorBaseAvisos):
    def get(self, request):
        """Mis avisos (los últimos 100) y cuántos no he leído."""
        avisos = self.servicio.listar(self.actor)
        return Response({"noLeidos": sum(1 for a in avisos if not a.leido), "avisos": AvisoSerializer(avisos, many=True).data})


@extend_schema(tags=["Avisos"], request=None, responses={204: None})
class ControladorLeido(ControladorBaseAvisos):
    def post(self, request, aviso_id):
        self.servicio.marcar_leido(self.actor, aviso_id)
        return Response(status=status.HTTP_204_NO_CONTENT)


@extend_schema(tags=["Avisos"], request=None, responses={204: None})
class ControladorLeerTodos(ControladorBaseAvisos):
    def post(self, request):
        self.servicio.marcar_todos(self.actor)
        return Response(status=status.HTTP_204_NO_CONTENT)


@extend_schema(tags=["Avisos"], request=DispositivoSerializer, responses={204: None})
class ControladorDispositivos(ControladorBaseAvisos):
    serializer_class = DispositivoSerializer

    def post(self, request):
        """Registra el token de Expo del celular para recibir notificaciones push."""
        datos = DispositivoSerializer(data=request.data)
        datos.is_valid(raise_exception=True)
        self.servicio.registrar_dispositivo(self.actor, datos.validated_data["token"])
        return Response(status=status.HTTP_204_NO_CONTENT)

    def delete(self, request):
        """Al cerrar sesión: este celular deja de recibir notificaciones."""
        token = request.data.get("token", "") if isinstance(request.data, dict) else ""
        if token:
            self.servicio.olvidar_dispositivo(token)
        return Response(status=status.HTTP_204_NO_CONTENT)


@extend_schema(tags=["Avisos"], request=None, responses={200: None, 403: None})
class ControladorRecordatorios(GenericAPIView):
    """POST /api/avisos/recordatorios/  (cabecera X-Token-Recordatorios)

    En la NUBE no hay un servicio que corra cada hora (en Render es de pago). Un programador
    externo gratuito (GitHub Actions, ver .github/workflows/recordatorios.yml) llama aquí cada hora.
    Lo protege un código secreto (RECORDATORIOS_TOKEN); sin él responde 403. Es seguro llamarlo
    varias veces: cada venta se recuerda una sola vez.
    """

    permission_classes = []
    authentication_classes = []
    throttle_classes = []

    def post(self, request):
        import hmac
        import os

        from django.utils import timezone

        esperado = os.getenv("RECORDATORIOS_TOKEN", "")
        recibido = request.headers.get("X-Token-Recordatorios", "")
        if len(esperado) < 16 or not hmac.compare_digest(esperado, recibido):
            return Response({"detail": "No autorizado."}, status=status.HTTP_403_FORBIDDEN)
        total = construir_servicio_avisos().enviar_recordatorios(timezone.localdate())
        return Response({"recordatoriosEnviados": total})
