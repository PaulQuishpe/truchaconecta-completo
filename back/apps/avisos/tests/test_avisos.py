"""Pruebas de avisos: bandeja privada, recordatorio de 15 días (una sola vez) y registro del celular."""
from datetime import date

from django.core.management import call_command

from apps.avisos.contenedor import construir_servicio_avisos
from apps.avisos.models import Aviso
from apps.avisos.repositories import EnviadorPushNulo, RepositorioAvisosDjango
from apps.avisos.services import ServicioAvisos
from apps.nucleo.pruebas import PruebaApi, crear_importacion, crear_venta
from apps.reservas.models import Reserva


class PruebasAvisos(PruebaApi):
    def test_recordatorio_15_dias_antes_solo_a_pendientes_y_una_vez(self):
        venta = crear_venta(crear_importacion(), fecha_entrega=date(2027, 2, 1))
        Reserva.objects.create(usuario=self.ana, lote=venta, cantidad=1000, total=150)
        Reserva.objects.create(usuario=self.luis, lote=venta, cantidad=1000, total=150, estado="confirmada")
        push = EnviadorPushNulo()
        servicio = ServicioAvisos(RepositorioAvisosDjango(), push)
        self.assertEqual(servicio.enviar_recordatorios(date(2027, 1, 10)), 0)  # faltan 22 días
        self.assertEqual(servicio.enviar_recordatorios(date(2027, 1, 17)), 1)  # faltan 15: solo Ana (pendiente)
        self.assertEqual(servicio.enviar_recordatorios(date(2027, 1, 18)), 0)  # ya se avisó
        aviso = Aviso.objects.get(tipo="confirmar")
        self.assertEqual((aviso.usuario, aviso.titulo), (self.ana, "Confirma tu reserva"))
        self.assertIn("15 días", aviso.cuerpo)

    def test_bandeja_privada_marcar_leido_y_registrar_celular(self):
        construir_servicio_avisos().aviso_reserva(self.ana.id, "Pago registrado", "Hola")
        self.entrar(self.ana)
        r = self.client.get("/api/avisos/")
        self.assertEqual((r.data["noLeidos"], r.data["avisos"][0]["titulo"]), (1, "Pago registrado"))
        aviso_id = r.data["avisos"][0]["id"]
        self.assertEqual(self.client.post(f"/api/avisos/{aviso_id}/leido/").status_code, 204)
        self.assertEqual(self.client.get("/api/avisos/").data["noLeidos"], 0)
        self.assertEqual(self.client.post("/api/avisos/dispositivos/", {"token": "ExponentPushToken[abcdefghij12345]"}, format="json").status_code, 204)
        self.assertEqual(self.client.post("/api/avisos/dispositivos/", {"token": "otra-cosa"}, format="json").status_code, 400)
        self.salir()
        self.entrar(self.luis)
        self.assertEqual(self.client.post(f"/api/avisos/{aviso_id}/leido/").status_code, 404)  # ajeno

    def test_comando_enviar_recordatorios(self):
        call_command("enviar_recordatorios", stdout=open("/dev/null", "w"))


class PruebasRecordatoriosPorHttp(PruebaApi):
    """En la nube, GitHub Actions llama cada hora a /api/avisos/recordatorios/ con un código secreto."""

    def test_sin_codigo_o_con_codigo_malo_403_y_con_el_correcto_200(self):
        from unittest import mock

        url = "/api/avisos/recordatorios/"
        with mock.patch.dict("os.environ", {"RECORDATORIOS_TOKEN": "codigo-secreto-de-prueba-123"}):
            self.assertEqual(self.client.post(url).status_code, 403)
            self.assertEqual(self.client.post(url, HTTP_X_TOKEN_RECORDATORIOS="otro").status_code, 403)
            r = self.client.post(url, HTTP_X_TOKEN_RECORDATORIOS="codigo-secreto-de-prueba-123")
            self.assertEqual((r.status_code, r.data["recordatoriosEnviados"]), (200, 0))
        with mock.patch.dict("os.environ", {"RECORDATORIOS_TOKEN": ""}):
            # Si no se configuró el código, nadie puede llamarlo (ni siquiera con un código vacío).
            self.assertEqual(self.client.post(url, HTTP_X_TOKEN_RECORDATORIOS="").status_code, 403)
