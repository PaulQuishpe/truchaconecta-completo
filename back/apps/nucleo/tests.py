"""Pruebas del núcleo: imágenes en base64, RLS y traducción de errores."""
from django.db import connections
from django.test import SimpleTestCase

from apps.nucleo.excepciones import Conflicto, ErrorPersistencia, ErrorValidacion
from apps.nucleo.imagenes import ImagenInvalida, imagen_desde_base64
from apps.nucleo.manejador_errores import manejar_errores
from apps.nucleo.pruebas import base64_imagen, bytes_imagen
from apps.nucleo.rls import activar_rls

import base64


class PruebasImagenes(SimpleTestCase):
    def test_acepta_png_real_y_pone_la_extension_correcta(self):
        archivo = imagen_desde_base64(base64_imagen("PNG"), 2 * 1024 * 1024)
        self.assertTrue(archivo.name.endswith(".png"))

    def test_acepta_encabezado_data_url(self):
        archivo = imagen_desde_base64("data:image/jpeg;base64," + base64_imagen("JPEG"), 2 * 1024 * 1024)
        self.assertTrue(archivo.name.endswith(".jpg"))

    def test_rechaza_un_gif_aunque_diga_ser_jpg(self):
        with self.assertRaisesMessage(ImagenInvalida, "JPG o PNG"):
            imagen_desde_base64(base64_imagen("GIF"), 2 * 1024 * 1024)

    def test_rechaza_texto_que_no_es_imagen(self):
        with self.assertRaises(ImagenInvalida):
            imagen_desde_base64(base64.b64encode(b"esto no es una foto").decode(), 2 * 1024 * 1024)

    def test_rechaza_si_supera_el_peso(self):
        with self.assertRaisesMessage(ImagenInvalida, "no puede superar"):
            imagen_desde_base64(base64.b64encode(bytes_imagen("PNG", (400, 400))).decode(), 100)


class PruebasNucleo(SimpleTestCase):
    databases = {"default"}

    def test_rls_no_hace_nada_en_sqlite(self):
        self.assertEqual(connections["default"].vendor, "sqlite")
        activar_rls(using="default")  # No debe lanzar error.

    def test_manejador_traduce_errores_del_negocio(self):
        self.assertEqual(manejar_errores(ErrorPersistencia(), {}).status_code, 503)
        self.assertEqual(manejar_errores(Conflicto(), {}).status_code, 409)
        respuesta = manejar_errores(ErrorValidacion({"password": ["Muy corta."]}), {})
        self.assertEqual((respuesta.status_code, respuesta.data), (400, {"password": ["Muy corta."]}))


class PruebasAlmacenBaseDatos(__import__("django.test", fromlist=["TestCase"]).TestCase):
    """Archivos dentro de PostgreSQL (nube): guardar, leer, existe, borrar y protección contra "../"."""

    def test_guarda_lee_y_borra(self):
        from django.core.files.base import ContentFile

        from apps.nucleo.archivos import AlmacenBaseDatos

        almacen = AlmacenBaseDatos(prefijo="fotos", base_url="/media/")
        nombre = almacen.save("lotes/a.jpg", ContentFile(b"hola"))
        self.assertTrue(almacen.exists(nombre))
        self.assertEqual((almacen.open(nombre).read(), almacen.size(nombre)), (b"hola", 4))
        self.assertEqual(almacen.url(nombre), "/media/lotes/a.jpg")
        self.assertNotEqual(almacen.save("lotes/a.jpg", ContentFile(b"otro")), nombre)  # no pisa el anterior
        almacen.delete(nombre)
        self.assertFalse(almacen.exists(nombre))

    def test_no_permite_salir_de_su_almacen(self):
        from django.core.exceptions import SuspiciousFileOperation

        from apps.nucleo.archivos import AlmacenBaseDatos

        almacen = AlmacenBaseDatos(prefijo="comprobantes")
        self.assertFalse(almacen.exists("../documentos/x.pdf"))
        with self.assertRaises(SuspiciousFileOperation):
            almacen.open("../documentos/x.pdf")
