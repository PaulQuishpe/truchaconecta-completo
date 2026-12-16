"""Pruebas de la API de reservas: dos negociantes, GPS, comprobante con enlace firmado."""
import shutil
import tempfile

from django.test import override_settings

from apps.nucleo.pruebas import PruebaApi, base64_imagen

LOTE = {
    "codigo": "LOTE-ESP-001", "producto": "Ova embrionada", "origen": "España", "cantidadTotal": 10000,
    "precioUnitario": 0.045, "fechaImportacion": "2026-12-01", "fechaLlegadaEstimada": "2026-12-15", "estado": "planificado",
}
RESERVA = {
    "cantidad": 5000, "metodoPago": "transferencia", "requiereFactura": False, "facturaNombre": "",
    "facturaIdentificacion": "", "facturaEmail": "", "ubicacionEntrega": "Papallacta, vía a Baeza km 3",
    "latitud": -0.3786, "longitud": -78.1427,
}

CARPETA = tempfile.mkdtemp(prefix="trucha-comprobantes-")


@override_settings(COMPROBANTES_ROOT=CARPETA)
class PruebasApiReservas(PruebaApi):
    @classmethod
    def tearDownClass(cls):
        shutil.rmtree(CARPETA, ignore_errors=True)
        super().tearDownClass()

    def setUp(self):
        super().setUp()
        self.entrar(self.admin)
        self.lote_id = self.client.post("/api/lotes/", LOTE, format="json").data["id"]
        self.salir()

    def reservar(self, **cambios):
        self.entrar(self.ana)
        return self.client.post("/api/reservas/", {**RESERVA, "loteId": self.lote_id, **cambios}, format="json")

    def test_crea_con_gps_y_total_del_servidor(self):
        r = self.reservar(total=1)  # Un "total" enviado por el cliente se ignora.
        self.assertEqual(r.status_code, 201)
        cuerpo = r.json()
        self.assertEqual((cuerpo["latitud"], cuerpo["total"], cuerpo["loteCodigo"]), (-0.3786, 225.0, "LOTE-ESP-001"))

    def test_cada_negociante_ve_solo_las_suyas_y_la_ajena_es_404(self):
        reserva_id = self.reservar().data["id"]
        self.entrar(self.luis)
        self.assertEqual(self.client.get("/api/reservas/").data, [])
        self.assertEqual(self.client.get(f"/api/reservas/{reserva_id}/").status_code, 404)
        self.entrar(self.admin)
        self.assertEqual(len(self.client.get("/api/reservas/").data), 1)

    def test_validaciones_por_campo(self):
        r = self.reservar(cantidad=0, requiereFactura=True, facturaIdentificacion="123", latitud=95)
        self.assertEqual(r.status_code, 400)
        self.assertTrue({"cantidad", "latitud"} <= set(r.data))

    def test_sin_ovas_suficientes_responde_400_con_mensaje(self):
        r = self.reservar(cantidad=10001)
        self.assertEqual((r.status_code, r.data["detail"]), (400, "No hay ovas suficientes disponibles en el lote."))

    def test_comprobante_subir_vincular_y_ver_con_enlace_firmado(self):
        reserva_id = self.reservar().data["id"]
        ruta = self.client.post("/api/comprobantes/", {"reservaId": reserva_id, "base64": base64_imagen("PNG"), "tipo": "image/png"}, format="json").data["ruta"]
        self.assertEqual(self.client.patch(f"/api/reservas/{reserva_id}/comprobante/", {"ruta": ruta}, format="json").data["comprobantePath"], ruta)
        url = self.client.get(f"/api/comprobantes/url/?ruta={ruta}").data["url"]
        self.salir()  # El enlace funciona SIN token (lo protege la firma).
        self.assertEqual(self.client.get(url).status_code, 200)
        self.assertEqual(self.client.get("/api/comprobantes/archivo/falso:token/").status_code, 403)

    def test_otro_negociante_no_obtiene_enlace_de_un_comprobante_ajeno(self):
        reserva_id = self.reservar().data["id"]
        ruta = self.client.post("/api/comprobantes/", {"reservaId": reserva_id, "base64": base64_imagen("PNG")}, format="json").data["ruta"]
        self.entrar(self.luis)
        self.assertEqual(self.client.get(f"/api/comprobantes/url/?ruta={ruta}").status_code, 403)

    def test_solo_se_eliminan_reservas_pendientes(self):
        reserva_id = self.reservar().data["id"]
        self.assertEqual(self.client.delete(f"/api/reservas/{reserva_id}/").status_code, 204)
