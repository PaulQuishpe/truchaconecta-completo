"""Repositorio real de usuarios: única pieza de cuentas que toca la base."""
from django.contrib.auth import get_user_model
from django.db import transaction

from apps.cuentas.interfaces import RepositorioUsuarios
from apps.cuentas.models import Perfil
from apps.nucleo.persistencia import traducir_errores


class RepositorioUsuariosDjango(RepositorioUsuarios):
    def existe_email(self, email):
        with traducir_errores():
            Usuario = get_user_model()
            return Usuario.objects.filter(username__iexact=email).exists() or Usuario.objects.filter(
                email__iexact=email
            ).exists()

    def crear(self, nombre, email, password, telefono, negocio, rol):
        with traducir_errores(), transaction.atomic():
            # create_user CIFRA la contraseña (nunca se guarda en texto plano).
            usuario = get_user_model().objects.create_user(username=email, email=email, password=password)
            Perfil.objects.create(usuario=usuario, nombre=nombre, telefono=telefono, negocio=negocio, rol=rol)
            if rol == Perfil.Rol.ADMIN:
                # Puede entrar también al panel /admin/ de Django (pero no es superusuario).
                usuario.is_staff = True
                usuario.save(update_fields=["is_staff"])
            return usuario

    def administradores(self):
        with traducir_errores():
            return list(Perfil.objects.select_related("usuario").filter(rol=Perfil.Rol.ADMIN).order_by("nombre"))

    def perfil_de(self, usuario):
        with traducir_errores():
            perfil = Perfil.objects.filter(usuario=usuario).first()
            if perfil is None:
                # Un superusuario creado con "createsuperuser" no tiene perfil: se le crea uno de administrador.
                rol = Perfil.Rol.ADMIN if usuario.is_superuser else Perfil.Rol.NEGOCIANTE
                perfil = Perfil.objects.create(usuario=usuario, nombre=usuario.get_username(), rol=rol)
            return perfil
