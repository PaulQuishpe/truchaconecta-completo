"""Lógica de negocio de las importaciones (solo el administrador llega aquí).

Reglas:
  - El código se genera solo: IMP-<año de llegada>-<número>.
  - Los alevines obtenidos no pueden ser más que las ovas importadas.
  - Tampoco pueden ser menos que los alevines que YA se pusieron a la venta con ella.
  - Una importación con ventas no se borra (es historial).
  - Documentos: PDF, JPG o PNG reales (se revisa el contenido), máximo 5 MB.
"""
import base64
import binascii

from apps.importaciones.interfaces import RepositorioImportaciones
from apps.nucleo.excepciones import Conflicto, ErrorValidacion, NoEncontrado
from apps.nucleo.imagenes import detectar_formato


class ImportacionNoEncontrada(NoEncontrado):
    mensaje = "La importación no existe."


class ImportacionConVentas(Conflicto):
    mensaje = "No se puede eliminar: ya hay ventas de alevines de esta importación."


def leer_documento(texto, max_bytes):
    """Convierte el base64 en bytes y decide el tipo por el CONTENIDO. Lanza ErrorValidacion."""
    if not isinstance(texto, str) or not texto.strip():
        raise ErrorValidacion({"documento": ["Envía el archivo."]})
    limpio = texto.split(",", 1)[1] if texto.startswith("data:") else texto
    try:
        contenido = base64.b64decode(limpio, validate=False)
    except (binascii.Error, ValueError) as error:
        raise ErrorValidacion({"documento": ["El archivo no tiene un formato válido."]}) from error
    if len(contenido) > max_bytes:
        raise ErrorValidacion({"documento": [f"El archivo no puede superar {max_bytes // (1024 * 1024)} MB."]})
    if contenido.startswith(b"%PDF-"):
        return contenido, "application/pdf"
    formato = detectar_formato(contenido)
    if formato in ("JPEG", "PNG"):
        return contenido, f"image/{formato.lower()}"
    raise ErrorValidacion({"documento": ["Solo se aceptan PDF, JPG o PNG."]})


class ServicioImportaciones:
    def __init__(self, repositorio: RepositorioImportaciones, max_bytes_documento=5 * 1024 * 1024):
        self._repo = repositorio
        self._max = max_bytes_documento

    def listar(self, anio=None, pais=None):
        return self._repo.listar(anio, (pais or "").strip() or None)

    def obtener(self, importacion_id):
        importacion = self._repo.obtener_por_id(importacion_id)
        if importacion is None:
            raise ImportacionNoEncontrada()
        return importacion

    def ventas(self, importacion_id):
        self.obtener(importacion_id)
        return self._repo.ventas(importacion_id)

    def crear(self, datos):
        self._validar_alevines(datos.get("alevines_obtenidos"), datos["cantidad_ovas"], 0)
        datos = {**datos, "codigo": self._repo.siguiente_codigo(datos["fecha_llegada"].year)}
        return self._repo.crear(datos)

    def actualizar(self, importacion_id, datos):
        actual = self.obtener(importacion_id)
        ovas = datos.get("cantidad_ovas", actual.cantidad_ovas)
        obtenidos = datos.get("alevines_obtenidos", actual.alevines_obtenidos)
        self._validar_alevines(obtenidos, ovas, self._repo.asignado(actual.id))
        return self._repo.actualizar(actual, datos)

    def eliminar(self, importacion_id):
        actual = self.obtener(importacion_id)
        if self._repo.tiene_ventas(actual.id):
            raise ImportacionConVentas()
        self._repo.eliminar(actual)

    # ------------------------------------------------------------ documentos
    def subir_documento(self, importacion_id, nombre, base64_texto):
        importacion = self.obtener(importacion_id)
        contenido, tipo = leer_documento(base64_texto, self._max)
        return self._repo.guardar_documento(importacion, (nombre or "Documento").strip()[:120], tipo, contenido)

    def documento(self, importacion_id, documento_id):
        documento = self._repo.obtener_documento(importacion_id, documento_id)
        if documento is None:
            raise NoEncontrado("El documento no existe.")
        return documento, self._repo.abrir_documento(documento)

    def eliminar_documento(self, importacion_id, documento_id):
        documento, _ = self.documento(importacion_id, documento_id)
        self._repo.eliminar_documento(documento)

    # ------------------------------------------------------------ reglas
    @staticmethod
    def _validar_alevines(obtenidos, ovas, ya_asignados):
        if obtenidos is None:
            if ya_asignados > ovas:
                raise ErrorValidacion({"cantidadOvas": [f"Ya hay {ya_asignados} alevines a la venta con esta importación."]})
            return
        if obtenidos > ovas:
            raise ErrorValidacion({"alevinesObtenidos": ["No pueden ser más que las ovas importadas."]})
        if obtenidos < ya_asignados:
            raise ErrorValidacion(
                {"alevinesObtenidos": [f"Ya hay {ya_asignados} alevines a la venta con esta importación; ajusta primero esas ventas."]}
            )
