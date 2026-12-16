"""Rutas principales.

MAPA DE LA API
  /api/auth/registro/              crear cuenta de negociante (devuelve access, refresh y perfil)
  /api/auth/token/                 iniciar sesión con correo y contraseña
  /api/auth/token/refrescar/       pedir un access nuevo con el refresh (rotación)
  /api/auth/logout/                invalidar el refresh
  /api/auth/perfil/                datos del usuario del token
  /api/lotes/                      listar (?search=&estado=&page=) y crear (administrador)
  /api/lotes/<id>/                 ver, actualizar y eliminar
  /api/lotes/<id>/foto/            subir la foto (multipart o base64)
  /api/reservas/                   mis reservas y crear
  /api/reservas/<id>/              ver, actualizar y eliminar
  /api/reservas/<id>/comprobante/  vincular el comprobante subido
  /api/comprobantes/               subir comprobante; url/ (enlace firmado); archivo/<token>/
  /api/salud/                      comprobar que el servidor responde
  /api/docs/                       documentación interactiva (Swagger)
  /admin/                          panel de administración
"""
from django.conf import settings
from django.conf.urls.static import static
from django.contrib import admin
from django.http import JsonResponse
from django.urls import include, path
from django.views.generic import RedirectView
from drf_spectacular.views import SpectacularAPIView, SpectacularSwaggerView

from apps.reservas.urls import urlpatterns_comprobantes, urlpatterns_reservas


def salud(_request):
    return JsonResponse({"app": "TruchaConecta API (Django)", "ok": True})


urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/salud/", salud, name="salud"),
    path("api/auth/", include("apps.cuentas.urls")),
    path("api/lotes/", include("apps.lotes.urls")),
    path("api/reservas/", include(urlpatterns_reservas)),
    path("api/comprobantes/", include(urlpatterns_comprobantes)),
    path("api/schema/", SpectacularAPIView.as_view(), name="schema"),
    path("api/docs/", SpectacularSwaggerView.as_view(url_name="schema"), name="docs"),
    path("", RedirectView.as_view(url="/api/docs/")),
] + static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
