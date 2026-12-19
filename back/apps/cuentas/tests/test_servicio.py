"""Pruebas UNITARIAS del servicio de cuentas: repositorio en memoria, sin base de datos."""
from types import SimpleNamespace

from django.test import SimpleTestCase

from apps.cuentas.interfaces import RepositorioUsuarios
from apps.cuentas.services import ServicioCuentas
from apps.nucleo.excepciones import ErrorValidacion


class RepositorioUsuariosMemoria(RepositorioUsuarios):
    """Cumple el MISMO contrato que el repositorio real (principio L)."""

    def __init__(self):
        self.usuarios = []

    def existe_email(self, email):
        return any(u.email == email for u in self.usuarios)

    def crear(self, nombre, email, password, telefono, negocio, rol):
        usuario = SimpleNamespace(id=len(self.usuarios) + 1, email=email, nombre=nombre, rol=rol)
        self.usuarios.append(usuario)
        return usuario

    def perfil_de(self, usuario):
        return usuario


class PruebasServicioCuentas(SimpleTestCase):
    def setUp(self):
        self.repo = RepositorioUsuariosMemoria()
        self.servicio = ServicioCuentas(self.repo)

    def registrar(self, **cambios):
        datos = {"nombre": "Ana Pérez", "email": "Ana@Correo.ec", "password": "Trucha-Segura-9", "telefono": "0991234567", "negocio": "Criadero"}
        return self.servicio.registrar(**{**datos, **cambios})

    def test_registra_negociante_con_correo_en_minusculas(self):
        usuario = self.registrar()
        self.assertEqual((usuario.email, usuario.rol), ("ana@correo.ec", "negociante"))

    def test_contrasena_12345678_se_rechaza(self):
        with self.assertRaises(ErrorValidacion) as error:
            self.registrar(password="12345678")
        self.assertIn("password", error.exception.campos)

    def test_junta_correo_repetido_y_contrasena_debil_en_una_sola_respuesta(self):
        self.registrar()
        with self.assertRaises(ErrorValidacion) as error:
            self.registrar(password="123")
        self.assertEqual(sorted(error.exception.campos), ["email", "password"])

    def test_la_validacion_de_contrasena_se_puede_inyectar(self):
        servicio = ServicioCuentas(self.repo, validar_contrasena=lambda clave, usuario: None)
        self.assertEqual(servicio.registrar("Ana", "a@b.ec", "1", "0991234567", "X").email, "a@b.ec")
