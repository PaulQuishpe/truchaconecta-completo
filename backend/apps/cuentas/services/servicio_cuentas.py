"""Lógica de negocio de las cuentas.

El servicio no sabe de HTTP ni de SQL: recibe datos ya validados en su FORMA, aplica las
reglas de NEGOCIO y delega el guardado al repositorio.
"""
from types import SimpleNamespace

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
        """Crea una cuenta de NEGOCIANTE si cumple TODAS las reglas; si no, informa TODOS los problemas.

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
        en_construccion = SimpleNamespace(username=email, email=email, first_name=nombre, last_name="")
        try:
            self._validar_contrasena(password, en_construccion)
        except ValidationError as error:
            errores["password"] = list(error.messages)

        if errores:
            raise ErrorValidacion(errores)
        return self._repositorio.crear(nombre.strip(), email, password, telefono, negocio.strip(), "negociante")

    def perfil(self, usuario):
        """Datos de negocio del usuario autenticado."""
        return self._repositorio.perfil_de(usuario)
