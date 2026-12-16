"""Pruebas UNITARIAS del servicio de lotes (sin base de datos)."""
from datetime import date
from decimal import Decimal

from django.test import SimpleTestCase

from apps.lotes.excepciones import CodigoDuplicado, LoteConReservas, LoteNoEncontrado
from apps.lotes.services import ServicioLotes
from apps.lotes.tests.memoria import RepositorioLotesMemoria

DATOS = {
    "codigo": "LOTE-ESP-001", "producto": "Ova embrionada de trucha arcoíris", "origen": "España",
    "cantidad_total": 10000, "precio_unitario": Decimal("0.045"), "fecha_importacion": date(2026, 12, 1),
    "fecha_llegada_estimada": date(2026, 12, 15), "estado": "planificado", "doc_sanitaria": "",
}


class PruebasServicioLotes(SimpleTestCase):
    def setUp(self):
        self.repo = RepositorioLotesMemoria()
        self.servicio = ServicioLotes(self.repo)

    def test_codigo_repetido_sin_distinguir_mayusculas_es_conflicto_en_el_campo_codigo(self):
        self.servicio.crear(DATOS)
        with self.assertRaises(CodigoDuplicado) as error:
            self.servicio.crear({**DATOS, "codigo": "lote-esp-001"})
        self.assertEqual(error.exception.campo, "codigo")

    def test_al_editar_conservar_su_codigo_no_es_conflicto(self):
        lote = self.servicio.crear(DATOS)
        self.assertEqual(self.servicio.actualizar(lote.id, {**DATOS, "estado": "recibido"}).estado, "recibido")

    def test_busca_por_texto_y_estado_limpiando_espacios(self):
        self.servicio.crear(DATOS)
        self.servicio.crear({**DATOS, "codigo": "LOTE-B", "producto": "Ova de trucha marrón", "estado": "recibido"})
        self.assertEqual([l.codigo for l in self.servicio.listar("  marrón ")], ["LOTE-B"])
        self.assertEqual([l.codigo for l in self.servicio.listar(estado="planificado")], ["LOTE-ESP-001"])

    def test_no_se_elimina_un_lote_con_reservas(self):
        lote = self.servicio.crear(DATOS)
        self.repo.reservado[lote.id] = {"r1": 100}
        with self.assertRaises(LoteConReservas):
            self.servicio.eliminar(lote.id)

    def test_lote_inexistente_es_no_encontrado(self):
        with self.assertRaises(LoteNoEncontrado):
            self.servicio.obtener("no-existe")
