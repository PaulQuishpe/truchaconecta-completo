"""Pruebas UNITARIAS del servicio de ventas de alevines (repositorios en memoria, sin base de datos)."""
from datetime import date
from decimal import Decimal

from django.test import SimpleTestCase

from apps.lotes.excepciones import CodigoDuplicado, LoteConReservas, LoteNoEncontrado, SinAlevinesEnImportacion
from apps.lotes.services import ServicioLotes
from apps.lotes.tests.memoria import ImportacionesMemoria, NotificadorMemoria, RepositorioLotesMemoria
from apps.nucleo.excepciones import ErrorValidacion


class PruebasServicioVentas(SimpleTestCase):
    def setUp(self):
        self.repo = RepositorioLotesMemoria()
        self.importaciones = ImportacionesMemoria(self.repo)
        self.avisos = NotificadorMemoria()
        self.servicio = ServicioLotes(self.repo, self.importaciones, self.avisos)
        self.imp = self.importaciones.agregar(capacidad=100000)

    def datos(self, **cambios):
        base = {"importacion_id": self.imp.id, "talla": "3-5 cm", "cantidad_total": 50000, "cantidad_minima": 1000,
                "precio_unitario": Decimal("0.15"), "fecha_entrega": date(2027, 2, 1), "estado": "abierta"}
        return {**base, **cambios}

    def test_genera_el_codigo_y_avisa_a_los_criaderos(self):
        venta = self.servicio.crear(self.datos())
        self.assertEqual(venta.codigo, "ALV-2027-001")
        self.assertEqual(self.servicio.crear(self.datos(cantidad_total=10000)).codigo, "ALV-2027-002")
        self.assertEqual(self.avisos.nuevas, ["ALV-2027-001", "ALV-2027-002"])

    def test_no_pone_a_la_venta_mas_alevines_de_los_que_quedan_en_la_importacion(self):
        self.servicio.crear(self.datos(cantidad_total=80000))
        with self.assertRaises(SinAlevinesEnImportacion) as error:
            self.servicio.crear(self.datos(cantidad_total=30000))
        self.assertIn("20.000", error.exception.campos["cantidadTotal"][0])

    def test_importacion_inexistente_es_error_en_su_campo(self):
        with self.assertRaises(ErrorValidacion) as error:
            self.servicio.crear(self.datos(importacion_id="no-existe"))
        self.assertIn("importacionId", error.exception.campos)

    def test_codigo_repetido_es_conflicto(self):
        self.servicio.crear(self.datos(codigo="ALV-X1"))
        with self.assertRaises(CodigoDuplicado):
            self.servicio.crear(self.datos(codigo="alv-x1", cantidad_total=100))

    def test_bajar_la_cantidad_por_mortalidad_se_permite_aunque_haya_reservas(self):
        venta = self.servicio.crear(self.datos(cantidad_total=50000))
        self.repo.reservado[venta.id] = {"r1": 40000}
        actualizada = self.servicio.actualizar(venta.id, {"cantidad_total": 30000})
        self.assertEqual((actualizada.cantidad_total, actualizada.disponible), (30000, 0))

    def test_los_criaderos_solo_ven_ventas_abiertas(self):
        self.servicio.crear(self.datos())
        otra = self.servicio.crear(self.datos(cantidad_total=100))
        self.servicio.actualizar(otra.id, {"estado": "cerrada"})
        self.assertEqual(len(self.servicio.listar(solo_abiertas=True)), 1)
        self.assertEqual(len(self.servicio.listar()), 2)

    def test_no_se_elimina_una_venta_con_reservas_y_la_inexistente_es_404(self):
        venta = self.servicio.crear(self.datos())
        self.repo.reservado[venta.id] = {"r1": 1000}
        with self.assertRaises(LoteConReservas):
            self.servicio.eliminar(venta.id)
        with self.assertRaises(LoteNoEncontrado):
            self.servicio.obtener("no-existe")
