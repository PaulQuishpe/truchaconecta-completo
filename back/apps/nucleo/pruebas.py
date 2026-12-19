"""Herramientas compartidas por las pruebas de la API (no se usa en producción)."""
import base64
import io

from django.core.cache import cache
from PIL import Image
from rest_framework.test import APITestCase

from apps.cuentas.repositories import RepositorioUsuariosDjango

CLAVE = "Trucha-Segura-9"


def bytes_imagen(formato="PNG", tamano=(8, 8)):
    """Una imagen REAL pequeñita, generada en memoria con Pillow."""
    salida = io.BytesIO()
    Image.new("RGB", tamano, (12, 120, 140)).save(salida, format=formato)
    return salida.getvalue()


def base64_imagen(formato="PNG"):
    return base64.b64encode(bytes_imagen(formato)).decode()


class PruebaApi(APITestCase):
    """Base: limpia el contador del límite de intentos y crea usuarios de prueba."""

    def setUp(self):
        cache.clear()  # El límite de intentos se guarda en la caché: cada prueba empieza en cero.
        repo = RepositorioUsuariosDjango()
        self.admin = repo.crear("Importador", "admin@trucha.ec", CLAVE, "", "Importador", "admin")
        self.ana = repo.crear("Ana Pérez", "ana@trucha.ec", CLAVE, "0991234567", "Criadero Ana", "negociante")
        self.luis = repo.crear("Luis Mora", "luis@trucha.ec", CLAVE, "0991234567", "Criadero Luis", "negociante")

    def entrar(self, usuario):
        """Inicia sesión por la API y deja el access en el cliente."""
        respuesta = self.client.post("/api/auth/token/", {"email": usuario.email, "password": CLAVE}, format="json")
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {respuesta.data['access']}")
        return respuesta.data

    def salir(self):
        self.client.credentials()


def crear_importacion(**cambios):
    """Una importación de ejemplo directamente en la base (para preparar pruebas)."""
    from datetime import date
    from decimal import Decimal

    from apps.importaciones.models import Importacion

    datos = {
        "codigo": "IMP-2026-01", "pais": "Dinamarca", "proveedor": "AquaSearch", "fecha_llegada": date(2026, 10, 15),
        "cantidad_ovas": 150000, "alevines_obtenidos": 125000, "costo": Decimal("6750.00"), "certificado": "DK-2026-881",
    }
    datos.update(cambios)
    return Importacion.objects.create(**datos)


def crear_venta(importacion=None, **cambios):
    """Una venta de alevines de ejemplo directamente en la base."""
    from datetime import date
    from decimal import Decimal

    from apps.lotes.models import Lote

    datos = {
        "codigo": "ALV-2027-001", "importacion": importacion or crear_importacion(), "talla": "3-5 cm",
        "cantidad_total": 50000, "cantidad_minima": 1000, "precio_unitario": Decimal("0.15"),
        "fecha_entrega": date(2027, 2, 1), "punto_retiro": "Bodega Papallacta km 3",
    }
    datos.update(cambios)
    return Lote.objects.create(**datos)
