"""Traducción de errores técnicos de la base de datos."""
from contextlib import contextmanager

from django.db import Error as ErrorBaseDatos

from apps.nucleo.excepciones import ErrorPersistencia


@contextmanager
def traducir_errores():
    """Convierte un fallo técnico (PostgreSQL caído, disco lleno) en ErrorPersistencia.

    USO:
        with traducir_errores():
            return Modelo.objects.all()

    POR QUÉ: las capas superiores (servicio, controlador) no deben conocer los errores
    internos de PostgreSQL ni de psycopg. Solo conocen ErrorPersistencia (503).
    """
    try:
        yield
    except (ErrorBaseDatos, OSError) as error:
        # "from error" conserva el error original en el registro para poder depurar.
        raise ErrorPersistencia() from error
