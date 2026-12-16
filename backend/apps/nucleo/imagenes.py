"""Lectura y validación de imágenes que llegan en base64 dentro de un JSON.

POR QUÉ EXISTE: en algunos Android el envío multipart/form-data falla sin dar error. La app
envía la foto como texto base64 (igual que el comprobante de pago) y el servidor la convierte
en un archivo, comprobando con Pillow que sea una imagen REAL y de un tipo permitido.
"""
import base64
import binascii
import io

from django.core.files.base import ContentFile
from PIL import Image, UnidentifiedImageError

# Formato que informa Pillow -> extensión del archivo que se guarda.
EXTENSIONES = {"JPEG": "jpg", "PNG": "png", "WEBP": "webp"}


class ImagenInvalida(ValueError):
    """El texto recibido no es una imagen válida (el mensaje está listo para el usuario)."""


def detectar_formato(contenido: bytes):
    """Devuelve "JPEG", "PNG", "WEBP"... leyendo el CONTENIDO (no el nombre), o None si no es imagen."""
    try:
        with Image.open(io.BytesIO(contenido)) as imagen:
            imagen.verify()  # Revisa que el archivo no esté dañado ni sea otra cosa renombrada.
            return imagen.format
    except (UnidentifiedImageError, OSError, SyntaxError, ValueError):
        return None


def imagen_desde_base64(texto: str, max_bytes: int, formatos=("JPEG", "PNG"), nombre_base="foto"):
    """Convierte base64 en un archivo listo para guardar en un ImageField.

    Lanza ImagenInvalida si está vacío, pesa más de max_bytes o no es de un formato permitido.
    """
    if not isinstance(texto, str) or not texto.strip():
        raise ImagenInvalida("Envía la imagen.")
    # Si viene como "data:image/png;base64,....", se quita el encabezado.
    limpio = texto.split(",", 1)[1] if texto.startswith("data:") else texto
    try:
        contenido = base64.b64decode(limpio, validate=False)
    except (binascii.Error, ValueError) as error:
        raise ImagenInvalida("La imagen no tiene un formato válido.") from error

    if len(contenido) > max_bytes:
        raise ImagenInvalida(f"La imagen no puede superar {max_bytes // (1024 * 1024)} MB.")
    formato = detectar_formato(contenido)
    if formato not in formatos:
        permitidos = " o ".join(EXTENSIONES.get(f, f).upper() for f in formatos)
        raise ImagenInvalida(f"Solo se aceptan imágenes {permitidos}.")
    return ContentFile(contenido, name=f"{nombre_base}.{EXTENSIONES[formato]}")
