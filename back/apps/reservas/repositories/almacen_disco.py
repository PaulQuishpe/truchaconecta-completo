"""Comprobantes en un almacén PRIVADO (carpeta que no se publica, o la base de datos en la nube).

Ver apps/nucleo/archivos.py: ALMACEN_ARCHIVOS=disco (Docker) o bd (Render + Neon).
"""
import time

from django.core.exceptions import SuspiciousFileOperation
from django.core.files.base import File

from apps.nucleo.archivos import almacen
from apps.nucleo.excepciones import ReglaIncumplida
from apps.nucleo.persistencia import traducir_errores
from apps.reservas.interfaces import AlmacenComprobantes


class AlmacenComprobantesArchivos(AlmacenComprobantes):
    def __init__(self, storage=None):
        self._storage = storage

    @property
    def storage(self):
        return self._storage or almacen("comprobantes")

    def guardar(self, usuario_id, reserva_id, archivo):
        extension = archivo.name.rsplit(".", 1)[-1]
        ruta = f"{usuario_id}/{reserva_id}-{int(time.time() * 1000)}.{extension}"
        with traducir_errores():
            return self.storage.save(ruta, File(archivo, name=ruta))

    def existe(self, ruta):
        try:
            return self.storage.exists(ruta)
        except SuspiciousFileOperation:
            return False

    def abrir(self, ruta):
        try:
            return self.storage.open(ruta, "rb")
        except SuspiciousFileOperation as error:
            # Nunca se permite salir de la carpeta (por ejemplo con "../../settings.py").
            raise ReglaIncumplida("Ruta de comprobante inválida.") from error


# Nombre anterior (compatibilidad).
AlmacenComprobantesDisco = AlmacenComprobantesArchivos
