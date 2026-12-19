"""Pruebas de importaciones: solo administrador, código automático, mortalidad, cifras y documentos."""
import base64

from django.test import override_settings

from apps.nucleo.pruebas import PruebaApi, base64_imagen, crear_importacion, crear_venta

IMPORTACION = {"pais": "Dinamarca", "proveedor": "AquaSearch", "fechaLlegada": "2026-10-15", "cantidadOvas": 150000,
               "costo": "6750.00", "certificado": "DK-2026-881"}


@override_settings(DOCUMENTOS_ROOT="/tmp/trucha-pruebas-documentos")
class PruebasApiImportaciones(PruebaApi):
    def test_criadero_recibe_403(self):
        self.entrar(self.ana)
        self.assertEqual(self.client.get("/api/importaciones/").status_code, 403)

    def test_registra_con_codigo_automatico_y_calcula_mortalidad(self):
        self.entrar(self.admin)
        r = self.client.post("/api/importaciones/", IMPORTACION, format="json")
        self.assertEqual((r.status_code, r.data["codigo"], r.data["mortalidad"]), (201, "IMP-2026-01", None))
        self.assertEqual(self.client.post("/api/importaciones/", IMPORTACION, format="json").data["codigo"], "IMP-2026-02")
        r = self.client.patch(f"/api/importaciones/{r.data['id']}/", {"alevinesObtenidos": 125000}, format="json")
        self.assertEqual((r.data["mortalidad"], r.data["mortalidadPorcentaje"], r.data["sinAsignar"]), (25000, 16.7, 125000))

    def test_alevines_obtenidos_no_superan_ovas_ni_bajan_de_lo_vendido(self):
        imp = crear_importacion()
        crear_venta(imp, cantidad_total=100000)
        self.entrar(self.admin)
        self.assertIn("alevinesObtenidos", self.client.patch(f"/api/importaciones/{imp.id}/", {"alevinesObtenidos": 200000}, format="json").data)
        self.assertIn("alevinesObtenidos", self.client.patch(f"/api/importaciones/{imp.id}/", {"alevinesObtenidos": 90000}, format="json").data)

    def test_cifras_ventas_y_no_se_borra_con_ventas(self):
        imp = crear_importacion()
        crear_venta(imp, codigo="ALV-1", cantidad_total=50000)
        crear_venta(imp, codigo="ALV-2", cantidad_total=60000)
        self.entrar(self.admin)
        detalle = self.client.get(f"/api/importaciones/{imp.id}/").data
        self.assertEqual((detalle["numVentas"], detalle["aLaVenta"], detalle["sinAsignar"]), (2, 110000, 15000))
        self.assertEqual(len(self.client.get(f"/api/importaciones/{imp.id}/ventas/").data), 2)
        self.assertEqual(self.client.delete(f"/api/importaciones/{imp.id}/").status_code, 409)
        self.assertEqual(len(self.client.get("/api/importaciones/?anio=2026&pais=dinamarca").data), 1)
        self.assertEqual(len(self.client.get("/api/importaciones/?anio=2025").data), 0)

    def test_documentos_pdf_o_imagen_y_se_rechaza_otro_tipo(self):
        imp = crear_importacion()
        self.entrar(self.admin)
        pdf = base64.b64encode(b"%PDF-1.4\n%prueba\n").decode()
        r = self.client.post(f"/api/importaciones/{imp.id}/documentos/", {"nombre": "Certificado", "base64": pdf}, format="json")
        self.assertEqual((r.status_code, r.data["tipo"]), (201, "application/pdf"))
        descarga = self.client.get(f"/api/importaciones/{imp.id}/documentos/{r.data['id']}/")
        self.assertEqual((descarga.status_code, b"".join(descarga.streaming_content)[:5]), (200, b"%PDF-"))
        self.assertEqual(self.client.post(f"/api/importaciones/{imp.id}/documentos/", {"base64": base64_imagen()}, format="json").status_code, 201)
        texto = base64.b64encode(b"no soy un documento").decode()
        r = self.client.post(f"/api/importaciones/{imp.id}/documentos/", {"base64": texto}, format="json")
        self.assertEqual(r.status_code, 400)
        self.assertIn("documento", r.data)
        self.assertEqual(len(self.client.get(f"/api/importaciones/{imp.id}/").data["documentos"]), 2)


@override_settings(ALMACEN_ARCHIVOS="bd")
class PruebasDocumentosEnBaseDatos(PruebasApiImportaciones):
    """En la nube los documentos quedan en PostgreSQL y se borran con la importación."""

    def test_documentos_pdf_o_imagen_y_se_rechaza_otro_tipo(self):
        from apps.nucleo.models import ArchivoGuardado

        super().test_documentos_pdf_o_imagen_y_se_rechaza_otro_tipo()
        self.assertEqual(ArchivoGuardado.objects.filter(nombre__startswith="documentos/").count(), 2)
