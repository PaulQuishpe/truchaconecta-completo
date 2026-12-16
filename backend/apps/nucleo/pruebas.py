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
