"""Controladores de cuentas: registro, inicio de sesión, renovación, cierre de sesión y perfil.

Registro, login, refrescar y logout son PÚBLICOS (quien llega aún no tiene un token válido):
cada uno declara permission_classes = [AllowAny] y authentication_classes = [].
"""
from django.contrib.auth import authenticate
from drf_spectacular.utils import extend_schema
from rest_framework import status
from rest_framework.exceptions import AuthenticationFailed
from rest_framework.generics import GenericAPIView
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle
from rest_framework_simplejwt.exceptions import TokenError
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework_simplejwt.views import TokenRefreshView

from apps.cuentas import bloqueo
from apps.cuentas.contenedor import construir_servicio_cuentas
from apps.cuentas.permisos import EsAdministrador
from apps.cuentas.serializers import (
    AdministradorSerializer,
    LoginSerializer,
    PerfilSerializer,
    RefreshSerializer,
    RegistroSerializer,
    SesionSerializer,
    TokensSerializer,
)
from apps.cuentas.tokens import emitir_tokens


class ControladorPublico(GenericAPIView):
    """Base de los controladores públicos."""

    permission_classes = [AllowAny]
    # Vacío: si el cliente envía un token vencido, igual puede registrarse o iniciar sesión.
    authentication_classes = []
    fabrica_servicio = staticmethod(construir_servicio_cuentas)

    def sesion(self, usuario, codigo=status.HTTP_200_OK):
        """Respuesta común de registro y login: {access, refresh, perfil}."""
        perfil = self.fabrica_servicio().perfil(usuario)
        return Response({**emitir_tokens(usuario), "perfil": PerfilSerializer(perfil).data}, status=codigo)


class ControladorRegistro(ControladorPublico):
    """POST /api/auth/registro/ -> crea una cuenta de negociante y deja la sesión iniciada (201)."""

    serializer_class = RegistroSerializer
    # LÍMITE DE INTENTOS: más de 10 registros por minuto desde la misma IP -> 429.
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "registro"

    @extend_schema(responses={201: SesionSerializer}, tags=["Cuentas"])
    def post(self, request):
        # 1. Forma de los datos (si falla, DRF responde 400 solo).
        serializador = self.get_serializer(data=request.data)
        serializador.is_valid(raise_exception=True)
        # 2. Reglas de negocio y creación (correo repetido, contraseña débil -> 400 por campo).
        usuario = self.fabrica_servicio().registrar(**serializador.validated_data)
        # 3. Sesión iniciada: así la app entra directo después de registrarse.
        return self.sesion(usuario, status.HTTP_201_CREATED)


class ControladorLogin(ControladorPublico):
    """POST /api/auth/token/ -> con correo y contraseña correctos devuelve {access, refresh, perfil}."""

    serializer_class = LoginSerializer
    # Freno contra fuerza bruta: más de 5 intentos por minuto -> 429.
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "login"

    def get_authenticate_header(self, request):
        # Sin esto DRF convertiría el 401 en 403 (porque esta vista no tiene autenticación propia).
        return 'Bearer realm="api"'

    @extend_schema(responses={200: SesionSerializer}, tags=["Cuentas"])
    def post(self, request):
        serializador = self.get_serializer(data=request.data)
        serializador.is_valid(raise_exception=True)
        # El nombre de usuario de Django es el correo en minúsculas.
        email = serializador.validated_data["email"].strip().lower()
        ip = bloqueo.ip_de(request)
        # BLOQUEO TEMPORAL: si el correo o la IP acumularon varios fallos, 429 aunque la clave sea correcta.
        bloqueo.verificar(email, ip)
        usuario = authenticate(request, username=email, password=serializador.validated_data["password"])
        if usuario is None:
            bloqueo.registrar_fallo(email, ip)
            # El mismo mensaje para "no existe" y "clave mala": no se revela qué correos están registrados.
            raise AuthenticationFailed("Correo o contraseña incorrectos.")
        bloqueo.limpiar(email, ip)
        return self.sesion(usuario)


@extend_schema(tags=["Cuentas"], request=RefreshSerializer, responses={200: TokensSerializer})
class ControladorRefrescar(TokenRefreshView):
    """POST /api/auth/token/refrescar/ -> con un refresh válido devuelve {access, refresh}.

    ROTACIÓN: entrega un refresh NUEVO y el anterior pasa a la lista negra (no se puede reutilizar).
    """

    permission_classes = [AllowAny]
    authentication_classes = []


class ControladorLogout(ControladorPublico):
    """POST /api/auth/logout/ -> invalida el refresh (lista negra). Responde 204."""

    serializer_class = RefreshSerializer

    @extend_schema(responses={204: None}, tags=["Cuentas"])
    def post(self, request):
        try:
            RefreshToken(request.data.get("refresh", "")).blacklist()
        except TokenError:
            pass  # Un refresh vencido o inválido ya no sirve: no hay nada que cerrar.
        return Response(status=status.HTTP_204_NO_CONTENT)


class ControladorPerfil(GenericAPIView):
    """GET /api/auth/perfil/ -> datos del usuario del token (401 sin token)."""

    serializer_class = PerfilSerializer
    fabrica_servicio = staticmethod(construir_servicio_cuentas)

    @extend_schema(tags=["Cuentas"])
    def get(self, request):
        return Response(PerfilSerializer(self.fabrica_servicio().perfil(request.user)).data)


class ControladorAdministradores(GenericAPIView):
    """GET  /api/auth/administradores/ -> lista de administradores.
    POST /api/auth/administradores/ -> un administrador crea OTRO administrador (201).

    El registro público de la app SIEMPRE crea criaderos: así nadie puede darse permisos de
    administrador a sí mismo. Un criadero que llame aquí recibe 403.
    """

    permission_classes = [EsAdministrador]
    serializer_class = AdministradorSerializer
    fabrica_servicio = staticmethod(construir_servicio_cuentas)

    @extend_schema(responses={200: PerfilSerializer(many=True)}, tags=["Cuentas"])
    def get(self, request):
        return Response(PerfilSerializer(self.fabrica_servicio().administradores(), many=True).data)

    @extend_schema(responses={201: PerfilSerializer}, tags=["Cuentas"])
    def post(self, request):
        serializador = self.get_serializer(data=request.data)
        serializador.is_valid(raise_exception=True)
        servicio = self.fabrica_servicio()
        usuario = servicio.crear_administrador(request.user, **serializador.validated_data)
        return Response(PerfilSerializer(servicio.perfil(usuario)).data, status=status.HTTP_201_CREATED)
