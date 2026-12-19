"""Rutas principales.

MAPA DE LA API
  /api/auth/registro/              crear cuenta de negociante (devuelve access, refresh y perfil)
  /api/auth/token/                 iniciar sesión con correo y contraseña
  /api/auth/token/refrescar/       pedir un access nuevo con el refresh (rotación)
  /api/auth/logout/                invalidar el refresh
  /api/auth/perfil/                datos del usuario del token
  /api/importaciones/              historial de importaciones y registrar una (administrador)
  /api/importaciones/<id>/         ver, actualizar (alevines obtenidos -> mortalidad), eliminar
  /api/importaciones/<id>/ventas/  ventas de alevines que salieron de ella
  /api/importaciones/<id>/documentos/  adjuntar y descargar documentos (PDF/JPG/PNG)
  /api/lotes/                      VENTAS DE ALEVINES: listar (?search=&estado=&page=) y publicar (admin)
  /api/lotes/<id>/                 ver, actualizar (ej. bajar por mortalidad) y eliminar
  /api/lotes/<id>/foto/            subir la foto (multipart o base64)
  /api/reservas/                   mis reservas (con prioridad) y reservar
  /api/reservas/<id>/              ver, cambiar cantidad / cancelar (criadero), estado (admin)
  /api/reservas/<id>/confirmar/    confirmar fecha, forma de entrega y de pago (15 días antes)
  /api/reservas/<id>/pagos/        registrar un pago recibido (admin)
  /api/reservas/<id>/comprobante/  vincular el comprobante subido
  /api/reservas/entregas/<venta>/  orden de entrega por prioridad (admin)
  /api/historial/compras/          historial de compras del criadero (?anio=)
  /api/historial/ventas/           historial de ventas (?desde=&hasta=&criadero=) (admin)
  /api/avisos/                     bandeja de avisos; dispositivos/ registra el celular para push
  /api/comprobantes/               subir comprobante; url/ (enlace firmado); archivo/<token>/
  /api/salud/                      comprobar que el servidor responde
  /api/docs/                       documentación interactiva (Swagger)
  /admin/                          panel de administración
"""
import mimetypes

from django.conf import settings
from django.conf.urls.static import static
from django.contrib import admin
from django.http import JsonResponse
from django.urls import include, path, re_path
from django.views.static import serve
from django.views.generic import RedirectView
from drf_spectacular.views import SpectacularAPIView, SpectacularSwaggerView

from apps.reservas.urls import urlpatterns_comprobantes, urlpatterns_historial, urlpatterns_reservas


def foto_publica(_request, ruta):
    """Foto PÚBLICA de una venta guardada en la base de datos (solo el almacén «fotos»)."""
    from django.http import FileResponse, Http404

    from apps.nucleo.archivos import almacen

    try:
        archivo = almacen("fotos").open(ruta, "rb")
    except Exception as error:  # noqa: BLE001 - no existe o nombre inválido: 404 igual
        raise Http404("La foto no existe.") from error
    respuesta = FileResponse(archivo, content_type=mimetypes.guess_type(ruta)[0] or "image/jpeg")
    respuesta["Cache-Control"] = "public, max-age=86400"
    return respuesta


def salud(_request):
    return JsonResponse({"app": "TruchaConecta API (Django)", "ok": True})


urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/salud/", salud, name="salud"),
    path("api/auth/", include("apps.cuentas.urls")),
    path("api/importaciones/", include("apps.importaciones.urls")),
    path("api/lotes/", include("apps.lotes.urls")),
    path("api/reservas/", include(urlpatterns_reservas)),
    path("api/comprobantes/", include(urlpatterns_comprobantes)),
    path("api/historial/", include(urlpatterns_historial)),
    path("api/avisos/", include("apps.avisos.urls")),
    path("api/schema/", SpectacularAPIView.as_view(), name="schema"),
    path("api/docs/", SpectacularSwaggerView.as_view(url_name="schema"), name="docs"),
    path("", RedirectView.as_view(url="/api/docs/")),
] + static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)

# En Docker (DEBUG=False) Django no publica /media/ por sí solo: se activa con SERVIR_MEDIA=True.
# Solo son las fotos PÚBLICAS de los lotes; los comprobantes van en otra carpeta y nunca se publican.
if settings.ALMACEN_ARCHIVOS == "bd":
    # En la nube las fotos están en la base de datos: esta vista las entrega.
    urlpatterns.insert(0, re_path(r"^media/(?P<ruta>.+)$", foto_publica, name="foto-publica"))
elif settings.SERVIR_MEDIA and not settings.DEBUG:
    urlpatterns += [re_path(r"^media/(?P<path>.*)$", serve, {"document_root": settings.MEDIA_ROOT})]
