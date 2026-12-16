"""Pruebas de la API de lotes: roles, 409, búsqueda, paginación, foto y 503."""
import uuid
from unittest import mock

from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import override_settings

from apps.lotes.controllers.lote_controller import ControladorBaseLotes
from apps.nucleo.excepciones import ErrorPersistencia
from apps.nucleo.pruebas import PruebaApi, base64_imagen, bytes_imagen

LOTE = {
    "codigo": "LOTE-ESP-001", "producto": "Ova embrionada de trucha arcoíris", "origen": "España",
    "cantidadTotal": 200000, "precioUnitario": 0.045, "fechaImportacion": "2026-12-01",
    "fechaLlegadaEstimada": "2026-12-15", "estado": "planificado", "docSanitaria": "",
}


@override_settings(MEDIA_ROOT="/tmp/trucha-pruebas-media")
class PruebasApiLotes(PruebaApi):
    def crear_lote(self, **cambios):
        # Se inicia sesión una sola vez por prueba (el login tiene límite de 5 por minuto).
        if not getattr(self, "_admin_dentro", False):
            self.entrar(self.admin)
            self._admin_dentro = True
        return self.client.post("/api/lotes/", {**LOTE, **cambios}, format="json")

    def test_sin_token_responde_401(self):
        self.assertEqual(self.client.get("/api/lotes/").status_code, 401)

    def test_admin_crea_con_campos_en_camelcase_y_disponible(self):
        r = self.crear_lote(codigo="lote-esp-001")
        self.assertEqual(r.status_code, 201)
        cuerpo = r.json()  # El JSON real que recibe la app (el precio viaja como número).
        self.assertEqual((cuerpo["codigo"], cuerpo["disponible"], cuerpo["precioUnitario"]), ("LOTE-ESP-001", 200000, 0.045))

    def test_codigo_repetido_responde_409_junto_al_campo(self):
        self.crear_lote()
        r = self.crear_lote(codigo="Lote-Esp-001")
        self.assertEqual(r.status_code, 409)
        self.assertIn("codigo", r.data)

    def test_negociante_consulta_pero_no_crea(self):
        self.entrar(self.ana)
        self._admin_dentro = False
        self.assertEqual(self.client.get("/api/lotes/").status_code, 200)
        self.assertEqual(self.client.post("/api/lotes/", LOTE, format="json").status_code, 403)

    def test_datos_invalidos_responden_400_por_campo(self):
        r = self.crear_lote(cantidadTotal=6000000000, fechaLlegadaEstimada="2026-11-01")
        self.assertEqual(r.status_code, 400)
        self.assertIn("cantidadTotal", r.data)

    def test_con_page_pagina_de_20_en_20_y_sin_page_devuelve_arreglo(self):
        for i in range(23):
            self.crear_lote(codigo=f"LOTE-{i:03d}")
        p1 = self.client.get("/api/lotes/?page=1")
        self.assertEqual((p1.data["count"], len(p1.data["results"]), p1.data["previous"]), (23, 20, None))
        self.assertIn("page=2", p1.data["next"])
        self.assertEqual(len(self.client.get("/api/lotes/?page=2").data["results"]), 3)
        self.assertEqual(len(self.client.get("/api/lotes/").data), 23)

    def test_busqueda_y_filtro_por_estado(self):
        self.crear_lote()
        self.crear_lote(codigo="OTRO-1", producto="Ova de trucha marrón", estado="recibido")
        r = self.client.get("/api/lotes/?search=marr&estado=recibido&page=1")
        self.assertEqual([l["codigo"] for l in r.data["results"]], ["OTRO-1"])

    def test_id_que_no_es_uuid_o_inexistente_responde_404(self):
        self.entrar(self.ana)
        self._admin_dentro = False
        self.assertEqual(self.client.get("/api/lotes/123/").status_code, 404)
        self.assertEqual(self.client.get(f"/api/lotes/{uuid.uuid4()}/").status_code, 404)

    def test_foto_en_base64_y_en_multipart(self):
        lote_id = self.crear_lote().data["id"]
        r = self.client.post(f"/api/lotes/{lote_id}/foto/", {"base64": base64_imagen("JPEG"), "tipo": "image/jpeg"}, format="json")
        self.assertEqual(r.status_code, 200)
        self.assertRegex(r.data["foto"], r"^http://testserver/media/lotes/.+\.jpg$")
        archivo = SimpleUploadedFile("foto.png", bytes_imagen("PNG"), content_type="image/png")
        self.assertEqual(self.client.post(f"/api/lotes/{lote_id}/foto/", {"foto": archivo}, format="multipart").status_code, 200)

    def test_foto_gif_o_pesada_responde_400_en_el_campo_foto(self):
        lote_id = self.crear_lote().data["id"]
        gif = self.client.post(f"/api/lotes/{lote_id}/foto/", {"base64": base64_imagen("GIF")}, format="json")
        self.assertEqual((gif.status_code, gif.data["foto"]), (400, ["Solo se aceptan fotos JPG o PNG."]))
        with override_settings(FOTO_MAX_BYTES=50):
            pesada = self.client.post(f"/api/lotes/{lote_id}/foto/", {"base64": base64_imagen("PNG")}, format="json")
        self.assertEqual(pesada.status_code, 400)

    def test_si_la_base_no_responde_la_api_contesta_503(self):
        class ServicioCaido:
            def listar(self, **_):
                raise ErrorPersistencia()

        self.entrar(self.ana)
        # Se reemplaza la fábrica del servicio (por eso existe "fabrica_servicio": las pruebas la cambian).
        with mock.patch.object(ControladorBaseLotes, "fabrica_servicio", staticmethod(lambda: ServicioCaido())):
            self.assertEqual(self.client.get("/api/lotes/").status_code, 503)
