"""python manage.py crear_admin

Deja lista la cuenta de ADMINISTRADOR (importador) con los datos de ADMIN_EMAIL,
ADMIN_PASSWORD y ADMIN_NOMBRE del archivo .env. Si ya existe, le asegura el rol.
También le da acceso al panel /admin/.
"""
import os

from django.contrib.auth import get_user_model
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError
from django.core.management.base import BaseCommand, CommandError

from apps.cuentas.models import Perfil


class Command(BaseCommand):
    help = "Crea o actualiza la cuenta de administrador definida en el archivo .env"

    def handle(self, *args, **opciones):
        email = os.getenv("ADMIN_EMAIL", "").strip().lower()
        password = os.getenv("ADMIN_PASSWORD", "")
        nombre = os.getenv("ADMIN_NOMBRE", "Administrador")
        if not email:
            raise CommandError("Define ADMIN_EMAIL en el archivo .env")

        Usuario = get_user_model()
        usuario = Usuario.objects.filter(username=email).first()
        if usuario is None:
            try:
                validate_password(password)
            except ValidationError as error:
                raise CommandError("ADMIN_PASSWORD no es segura: " + " ".join(error.messages)) from error
            usuario = Usuario.objects.create_user(username=email, email=email, password=password)
            self.stdout.write(self.style.SUCCESS(f"Administrador creado: {email}"))
        else:
            self.stdout.write(f"El usuario {email} ya existía: se le asegura el rol de administrador.")

        usuario.is_staff = True
        usuario.is_superuser = True
        usuario.save(update_fields=["is_staff", "is_superuser"])
        Perfil.objects.update_or_create(
            usuario=usuario, defaults={"nombre": nombre, "rol": Perfil.Rol.ADMIN, "negocio": "Importador"}
        )
        self.stdout.write(self.style.SUCCESS("Listo: puede iniciar sesión en la app y en /admin/."))
