"""
DÓNDE SE GUARDAN LOS ARCHIVOS (fotos de ventas, comprobantes de pago, documentos de importación).

  ALMACEN_ARCHIVOS=disco  (por defecto, Docker en tu PC) -> carpetas del servidor, como siempre.
  ALMACEN_ARCHIVOS=bd     (nube: Render + Neon)          -> dentro de PostgreSQL (tabla archivo_guardado).

El resto del código no sabe cuál se usa: siempre pide almacen("comprobantes") y llama a
save / open / exists / delete (la interfaz Storage de Django).
"""
from django.conf import settings
from django.core.exceptions import SuspiciousFileOperation
from django.core.files.base import ContentFile
from django.core.files.storage import FileSystemStorage, Storage, default_storage
from django.utils.deconstruct import deconstructible


def guarda_en_bd() -> bool:
    return getattr(settings, "ALMACEN_ARCHIVOS", "disco") == "bd"


@deconstructible
class AlmacenBaseDatos(Storage):
    """Storage de Django que guarda cada archivo como una fila de ArchivoGuardado."""

    def __init__(self, prefijo="", base_url=""):
        self.prefijo = prefijo.strip("/")
        self.base_url = base_url

    def _clave(self, nombre):
        nombre = str(nombre).replace("\\", "/").lstrip("/")
        # Nunca se permite "subir" de carpeta (protección igual a la del disco).
        if not nombre or any(parte in ("..", ".") for parte in nombre.split("/")):
            raise SuspiciousFileOperation(f"Nombre de archivo inválido: {nombre!r}")
        return f"{self.prefijo}/{nombre}" if self.prefijo else nombre

    def _modelo(self):
        from apps.nucleo.models import ArchivoGuardado

        return ArchivoGuardado

    def _open(self, name, mode="rb"):
        fila = self._modelo().objects.filter(nombre=self._clave(name)).only("contenido").first()
        if fila is None:
            raise FileNotFoundError(name)
        return ContentFile(bytes(fila.contenido), name=name)

    def _save(self, name, content):
        if hasattr(content, "seek"):
            content.seek(0)
        datos = b"".join(content.chunks()) if hasattr(content, "chunks") else content.read()
        self._modelo().objects.update_or_create(nombre=self._clave(name), defaults={"contenido": datos, "tamano": len(datos)})
        return name

    def exists(self, name):
        try:
            return self._modelo().objects.filter(nombre=self._clave(name)).exists()
        except SuspiciousFileOperation:
            return False

    def delete(self, name):
        if name:
            self._modelo().objects.filter(nombre=self._clave(name)).delete()

    def size(self, name):
        fila = self._modelo().objects.filter(nombre=self._clave(name)).only("tamano").first()
        if fila is None:
            raise FileNotFoundError(name)
        return fila.tamano

    def url(self, name):
        return f"{self.base_url}{name}"


def almacen(tipo: str) -> Storage:
    """tipo: "fotos" (públicas, /media/), "comprobantes" o "documentos" (privados)."""
    if guarda_en_bd():
        return AlmacenBaseDatos(prefijo=tipo, base_url=settings.MEDIA_URL if tipo == "fotos" else "")
    if tipo == "fotos":
        return default_storage  # MEDIA_ROOT (se lee en cada uso: las pruebas pueden cambiarlo)
    carpeta = {"comprobantes": settings.COMPROBANTES_ROOT, "documentos": settings.DOCUMENTOS_ROOT}[tipo]
    return FileSystemStorage(location=carpeta)


def almacen_fotos():
    """Para ImageField(storage=...): Django lo llama al cargar el modelo."""
    return almacen("fotos")
