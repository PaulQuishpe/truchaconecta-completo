"""Pruebas de la API de reservas: flujo completo por HTTP, privacidad, comprobante e historiales."""
from django.test import override_settings

from apps.avisos.models import Aviso
from apps.nucleo.pruebas import PruebaApi, base64_imagen, crear_importacion, crear_venta


@override_settings(COMPROBANTES_ROOT="/tmp/trucha-pruebas-comprobantes")
class PruebasApiReservas(PruebaApi):
    def setUp(self):
        super().setUp()
        self.venta = crear_venta(crear_importacion())

    def reservar(self, cantidad=10000):
        return self.client.post("/api/reservas/", {"loteId": str(self.venta.id), "cantidad": cantidad}, format="json")

    def adjuntar_comprobante(self, reserva_id):
        ruta = self.client.post("/api/comprobantes/", {"reservaId": reserva_id, "base64": base64_imagen()}, format="json").data["ruta"]
        return self.client.patch(f"/api/reservas/{reserva_id}/comprobante/", {"ruta": ruta}, format="json")

    def test_flujo_completo_reservar_confirmar_pagar_entregar(self):
        self.entrar(self.ana)
        r = self.reservar()
        self.assertEqual(r.status_code, 201)
        self.assertEqual((r.json()["total"], r.json()["prioridad"], r.json()["fechaConfirmacion"]), (1500.0, 1, "2027-01-17"))
        rid = r.data["id"]
        # Anticipo: exige comprobante
        confirmar = {"formaEntrega": "domicilio", "metodoPago": "anticipo", "ubicacionEntrega": "Vía Papallacta km 12",
                     "latitud": -0.36, "longitud": -78.14}
        self.assertEqual(self.client.post(f"/api/reservas/{rid}/confirmar/", confirmar, format="json").status_code, 400)
        self.assertEqual(self.adjuntar_comprobante(rid).status_code, 200)
        r = self.client.post(f"/api/reservas/{rid}/confirmar/", confirmar, format="json")
        self.assertEqual((r.status_code, r.data["estado"], r.data["formaEntrega"]), (200, "confirmada", "domicilio"))
        # Ya confirmada: la cantidad ya no se cambia (cancelar sí, ver la prueba de cancelación)
        self.assertEqual(self.client.patch(f"/api/reservas/{rid}/", {"cantidad": 12000}, format="json").status_code, 400)
        # El criadero no registra pagos
        self.assertEqual(self.client.post(f"/api/reservas/{rid}/pagos/", {"monto": "10"}, format="json").status_code, 403)
        # Administrador: pago, en camino, entregada
        self.salir()
        self.entrar(self.admin)
        r = self.client.post(f"/api/reservas/{rid}/pagos/", {"monto": "750.00"}, format="json")
        self.assertEqual((r.json()["montoPagado"], r.json()["saldo"]), (750.0, 750.0))
        self.assertEqual(self.client.patch(f"/api/reservas/{rid}/", {"estado": "en_camino"}, format="json").data["estado"], "en_camino")
        self.assertEqual(self.client.patch(f"/api/reservas/{rid}/", {"estado": "entregada"}, format="json").data["estado"], "entregada")
        self.assertEqual(Aviso.objects.filter(usuario=self.ana, tipo="reserva").count(), 3)

    def test_minimo_y_disponible_responden_400_con_mensaje(self):
        self.entrar(self.ana)
        self.assertIn("cantidad", self.reservar(cantidad=10).data)
        self.assertIn("alevines suficientes", self.reservar(cantidad=999999).data["detail"])

    def test_cada_criadero_ve_solo_las_suyas_y_la_ajena_es_404(self):
        self.entrar(self.ana)
        rid = self.reservar().data["id"]
        self.salir()
        self.entrar(self.luis)
        self.assertEqual(self.client.get("/api/reservas/").data, [])
        self.assertEqual(self.client.get(f"/api/reservas/{rid}/").status_code, 404)
        self.assertEqual(self.client.get("/api/historial/ventas/").status_code, 403)

    def test_comprobante_con_enlace_firmado_y_ajeno_403(self):
        self.entrar(self.ana)
        rid = self.reservar().data["id"]
        ruta = self.adjuntar_comprobante(rid).data["comprobantePath"]
        url = self.client.get("/api/comprobantes/url/", {"ruta": ruta}).data["url"]
        self.salir()
        self.assertEqual(self.client.get(url).status_code, 200)
        self.entrar(self.luis)
        self.assertEqual(self.client.get("/api/comprobantes/url/", {"ruta": ruta}).status_code, 403)

    def test_orden_de_entrega_e_historiales(self):
        self.entrar(self.ana)
        rid = self.reservar(20000).data["id"]
        self.client.post(f"/api/reservas/{rid}/confirmar/", {"formaEntrega": "retiro", "metodoPago": "contra_entrega"}, format="json")
        self.salir()
        self.entrar(self.luis)
        self.reservar(20000)
        self.salir()
        self.entrar(self.admin)
        self.client.patch(f"/api/lotes/{self.venta.id}/", {"cantidadTotal": 30000}, format="json")  # mortalidad
        r = self.client.get(f"/api/reservas/entregas/{self.venta.id}/")
        self.assertEqual([(f["prioridad"], f["asignado"], f["cobertura"]) for f in r.data["filas"]],
                         [(1, 20000, "completa"), (2, 10000, "parcial")])
        self.client.post(f"/api/reservas/{rid}/pagos/", {"monto": "3000"}, format="json")
        self.client.patch(f"/api/reservas/{rid}/", {"estado": "entregada"}, format="json")
        h = self.client.get("/api/historial/ventas/", {"desde": "2027-01-01", "hasta": "2027-12-31"}).json()
        self.assertEqual((h["vendidos"], h["entregados"], h["cobrado"], h["saldo"], h["mortalidadPorcentaje"]),
                         (40000, 20000, 3000.0, 3000.0, 16.7))
        solo_ana = self.client.get("/api/historial/ventas/", {"desde": "2027-01-01", "hasta": "2027-12-31", "criadero": self.ana.id}).json()
        self.assertEqual(solo_ana["vendidos"], 20000)
        self.assertEqual(len(self.client.get("/api/historial/criaderos/").data), 2)
        self.salir()
        self.entrar(self.ana)
        from django.utils import timezone

        compras = self.client.get("/api/historial/compras/", {"anio": timezone.localdate().year}).json()
        self.assertEqual((compras["alevines"], compras["gastado"], len(compras["compras"])), (20000, 3000.0, 1))


@override_settings(ALMACEN_ARCHIVOS="bd")
class PruebasComprobanteEnBaseDatos(PruebasApiReservas):
    """En la nube (Render) el comprobante se guarda en PostgreSQL, no en una carpeta."""

    def test_comprobante_con_enlace_firmado_y_ajeno_403(self):
        from apps.nucleo.models import ArchivoGuardado

        super().test_comprobante_con_enlace_firmado_y_ajeno_403()
        self.assertEqual(ArchivoGuardado.objects.filter(nombre__startswith="comprobantes/").count(), 1)
