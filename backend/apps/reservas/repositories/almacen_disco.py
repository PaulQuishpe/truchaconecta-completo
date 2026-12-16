"""Comprobantes en una carpeta del servidor que NO se publica (settings.COMPROBANTES_ROOT)."""
import time
from pathlib import Path

from django.conf import settings

from apps.nucleo.excepciones import ReglaIncumplida
from apps.nucleo.persistencia import traducir_errores
from apps.reservas.interfaces import AlmacenComprobantes


class AlmacenComprobantesDisco(AlmacenComprobantes):
    def __init__(self, carpeta=None):
        self._base = Path(carpeta or settings.COMPROBANTES_ROOT).resolve()

    def ruta_en_disco(self, ruta):
        completa = (self._base / ruta).resolve()
        # Nunca se permite salir de la carpeta (por ejemplo con "../../settings.py").
        if self._base not in completa.parents:
            raise ReglaIncumplida("Ruta de comprobante inválida.")
        return completa

    def guardar(self, usuario_id, reserva_id, archivo):
        extension = archivo.name.rsplit(".", 1)[-1]
        ruta = f"{usuario_id}/{reserva_id}-{int(time.time() * 1000)}.{extension}"
        destino = self.ruta_en_disco(ruta)
        with traducir_errores():
            destino.parent.mkdir(parents=True, exist_ok=True)
            with open(destino, "wb") as salida:
                for trozo in archivo.chunks():
                    salida.write(trozo)
        return ruta

    def existe(self, ruta):
        try:
            return self.ruta_en_disco(ruta).is_file()
        except ReglaIncumplida:
            return False
