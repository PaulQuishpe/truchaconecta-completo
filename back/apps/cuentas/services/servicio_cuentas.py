"""Lógica de negocio de las cuentas.

El servicio no sabe de HTTP ni de SQL: recibe datos ya validados en su FORMA, aplica las
reglas de NEGOCIO y delega el guardado al repositorio.
"""
from django.contrib.auth import get_user_model
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError

from apps.cuentas.interfaces import RepositorioUsuarios
from apps.nucleo.excepciones import ErrorValidacion


class ServicioCuentas:
    def __init__(self, repositorio: RepositorioUsuarios, validar_contrasena=validate_password):
        # Inyección de dependencias (principio D): ambas piezas llegan desde fuera.
        self._repositorio = repositorio
        self._validar_contrasena = validar_contrasena

    def registrar(self, nombre, email, password, telefono, negocio):
        """Registro PÚBLICO: siempre crea una cuenta de criadero (negociante), nunca de administrador."""
        return self._crear(nombre, email, password, telefono, negocio, "negociante")

    def crear_administrador(self, creador, nombre, email, password, telefono):
        """Un administrador da de alta a OTRO administrador (por ejemplo, un socio del importador).

        Solo se llama desde un endpoint protegido con EsAdministrador; aquí se vuelve a comprobar
        el rol del creador (defensa en profundidad): un criadero nunca puede crear administradores.
        """
        if self.perfil(creador).rol != "admin":
            raise ErrorValidacion({"detail": ["Solo un administrador puede crear otro administrador."]})
        return self._crear(nombre, email, password, telefono, "Importador", "admin")

    def administradores(self):
        """Perfiles de todos los administradores, para la pantalla «Administradores»."""
        return self._repositorio.administradores()

    def _crear(self, nombre, email, password, telefono, negocio, rol):
        """Crea la cuenta si cumple TODAS las reglas; si no, informa TODOS los problemas.

        Se juntan los errores antes de lanzar uno solo: así la app muestra cada mensaje junto a
        su casilla en una sola respuesta.
        """
        email = email.strip().lower()
        errores = {}

        # Regla 1: el correo no puede repetirse.
        if self._repositorio.existe_email(email):
            errores["email"] = ["Ese correo ya está registrado."]

        # Regla 2: la contraseña debe pasar los validadores de settings.py (mínimo 8, no común,
        # no solo números, no parecida al correo o al nombre).
        # Un usuario SIN guardar (no toca la base): el validador de "parecida al correo" necesita
        # un modelo real para armar su mensaje; con un objeto simple fallaba con error 500.
        en_construccion = get_user_model()(username=email, email=email, first_name=nombre, last_name="")
        try:
            self._validar_contrasena(password, en_construccion)
        except ValidationError as error:
            errores["password"] = list(error.messages)

        if errores:
            raise ErrorValidacion(errores)
        return self._repositorio.crear(nombre.strip(), email, password, telefono, negocio.strip(), rol)

    def perfil(self, usuario):
        """Datos de negocio del usuario autenticado."""
        return self._repositorio.perfil_de(usuario)
