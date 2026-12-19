"""Pruebas de la API de ventas de alevines: roles, importación, código automático, búsqueda, foto y 503."""
from unittest import mock

from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import override_settings

from apps.avisos.models import Aviso
from apps.lotes.controllers.lote_controller import ControladorBaseLotes
from apps.nucleo.excepciones import ErrorPersistencia
from apps.nucleo.pruebas import PruebaApi, base64_imagen, bytes_imagen, crear_importacion, crear_venta


@override_settings(MEDIA_ROOT="/tmp/trucha-pruebas-media")
class PruebasApiVentas(PruebaApi):
    def setUp(self):
        super().setUp()
        self.imp = crear_importacion()

    def publicar(self, **cambios):
        if not getattr(self, "_admin_dentro", False):
            self.entrar(self.admin)
            self._admin_dentro = True
        datos = {"importacionId": str(self.imp.id), "talla": "3-5 cm", "cantidadTotal": 50000, "cantidadMinima": 1000,
                 "precioUnitario": 0.15, "fechaEntrega": "2027-02-01", "puntoRetiro": "Bodega Papallacta"}
        return self.client.post("/api/lotes/", {**datos, **cambios}, format="json")

    def test_sin_token_responde_401(self):
        self.assertEqual(self.client.get("/api/lotes/").status_code, 401)

    def test_admin_publica_con_codigo_automatico_y_avisa_a_cada_criadero(self):
        r = self.publicar()
        self.assertEqual(r.status_code, 201)
        cuerpo = r.json()
        self.assertEqual((cuerpo["codigo"], cuerpo["disponible"], cuerpo["precioUnitario"]), ("ALV-2027-001", 50000, 0.15))
        self.assertEqual(cuerpo["fechaConfirmacion"], "2027-01-17")  # 15 días antes de la entrega
        self.assertEqual(cuerpo["importacion"]["pais"], "Dinamarca")
        self.assertEqual(Aviso.objects.filter(tipo="nueva_venta").count(), 2)  # Ana y Luis

    def test_no_supera_los_alevines_obtenidos_de_la_importacion(self):
        self.publicar(cantidadTotal=100000)
        r = self.publicar(cantidadTotal=30000)
        self.assertEqual(r.status_code, 400)
        self.assertIn("25.000", r.data["cantidadTotal"][0])

    def test_al_cerrar_una_venta_sus_alevines_sin_reservar_vuelven_a_la_importacion(self):
        primera = self.publicar(cantidadTotal=125000, estado="cerrada").json()
        self.assertEqual(primera["estado"], "abierta")  # una venta NUEVA siempre se publica abierta
        self.assertEqual(self.publicar(cantidadTotal=1000).status_code, 400)  # no queda nada
        self.client.patch(f"/api/lotes/{primera['id']}/", {"estado": "cerrada"}, format="json")
        imp = self.client.get(f"/api/importaciones/{self.imp.id}/").json()
        self.assertEqual(imp["sinAsignar"], 125000)
        self.assertEqual(self.publicar(cantidadTotal=30000).status_code, 201)
        # Reabrir la primera ya no cabe: 30.000 de esos alevines están en otra venta.
        r = self.client.patch(f"/api/lotes/{primera['id']}/", {"estado": "abierta"}, format="json")
        self.assertEqual(r.status_code, 400)

    def test_validaciones_por_campo(self):
        r = self.publicar(cantidadTotal=500, cantidadMinima=1000, importacionId=None)
        self.assertEqual(r.status_code, 400)
        r = self.publicar(cantidadMinima=60000)
        self.assertIn("cantidadMinima", r.data)

    def test_codigo_repetido_responde_409_junto_al_campo(self):
        self.publicar(codigo="ALV-X")
        r = self.publicar(codigo="alv-x", cantidadTotal=10, cantidadMinima=1)
        self.assertEqual(r.status_code, 409)
        self.assertIn("codigo", r.data)

    def test_criadero_consulta_solo_ventas_abiertas_y_no_publica(self):
        crear_venta(self.imp, codigo="ALV-A", cantidad_total=1000)
        crear_venta(self.imp, codigo="ALV-B", cantidad_total=1000, estado="cerrada")
        self.entrar(self.ana)
        self.assertEqual([v["codigo"] for v in self.client.get("/api/lotes/").data], ["ALV-A"])
        self.assertEqual(self.client.post("/api/lotes/", {}, format="json").status_code, 403)

    def test_busqueda_paginacion_y_404(self):
        for i in range(23):
            crear_venta(self.imp, codigo=f"ALV-{i:03d}", cantidad_total=100, talla="5-7 cm" if i == 0 else "3-5 cm")
        self.entrar(self.admin)
        p1 = self.client.get("/api/lotes/?page=1")
        self.assertEqual((p1.data["count"], len(p1.data["results"])), (23, 20))
        self.assertEqual(len(self.client.get("/api/lotes/?search=5-7").data), 1)
        self.assertEqual(self.client.get("/api/lotes/no-es-uuid/").status_code, 404)

    def test_foto_en_base64_y_en_multipart_y_gif_rechazado(self):
        venta = crear_venta(self.imp)
        self.entrar(self.admin)
        r = self.client.post(f"/api/lotes/{venta.id}/foto/", {"base64": base64_imagen()}, format="json")
        self.assertEqual(r.status_code, 200)
        self.assertTrue(r.data["foto"].startswith("http://testserver/media/lotes/"))
        archivo = SimpleUploadedFile("f.png", bytes_imagen(), content_type="image/png")
        self.assertEqual(self.client.post(f"/api/lotes/{venta.id}/foto/", {"foto": archivo}, format="multipart").status_code, 200)
        r = self.client.post(f"/api/lotes/{venta.id}/foto/", {"base64": base64_imagen("GIF")}, format="json")
        self.assertEqual(r.status_code, 400)
        self.assertIn("foto", r.data)

    def test_si_la_base_no_responde_la_api_contesta_503(self):
        self.entrar(self.admin)
        falla = mock.Mock(side_effect=ErrorPersistencia())
        with mock.patch.object(ControladorBaseLotes, "fabrica_servicio", staticmethod(lambda: mock.Mock(listar=falla))):
            r = self.client.get("/api/lotes/")
        self.assertEqual(r.status_code, 503)
