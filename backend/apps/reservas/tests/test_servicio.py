"""Pruebas UNITARIAS del servicio de reservas (repositorios en memoria)."""
import uuid
from datetime import date
from decimal import Decimal
from types import SimpleNamespace

from django.test import SimpleTestCase

from apps.lotes.tests.memoria import RepositorioLotesMemoria
from apps.nucleo.actor import Actor
from apps.reservas.excepciones import FaltaComprobante, ReservaNoEncontrada, SinOvasSuficientes
from apps.reservas.interfaces import AlmacenComprobantes, RepositorioReservas
from apps.reservas.services import ServicioReservas


class RepositorioReservasMemoria(RepositorioReservas):
    def __init__(self, lotes: RepositorioLotesMemoria):
        self.reservas = {}
        self.lotes = lotes

    def _sincronizar(self, r):
        cantidad = 0 if r.estado == "cancelada" else r.cantidad
        self.lotes.reservado.setdefault(r.lote_id, {})[r.id] = cantidad

    def listar(self, usuario_id=None):
        return [r for r in self.reservas.values() if usuario_id is None or r.usuario_id == usuario_id]

    def obtener_por_id(self, reserva_id):
        return self.reservas.get(reserva_id)

    def crear(self, usuario_id, lote, datos):
        r = SimpleNamespace(id=uuid.uuid4(), usuario_id=usuario_id, lote_id=lote.id, estado="pendiente",
                            fecha_entrega_estimada=None, comprobante="", **datos)
        self.reservas[r.id] = r
        self._sincronizar(r)
        return r

    def actualizar(self, reserva, datos):
        for campo, valor in datos.items():
            setattr(reserva, campo, valor)
        self._sincronizar(reserva)
        return reserva

    def eliminar(self, reserva):
        del self.reservas[reserva.id]

    def guardar_comprobante(self, reserva, ruta):
        reserva.comprobante = ruta
        return reserva


class AlmacenMemoria(AlmacenComprobantes):
    def __init__(self):
        self.archivos = set()

    def guardar(self, usuario_id, reserva_id, archivo):
        ruta = f"{usuario_id}/{reserva_id}-1.png"
        self.archivos.add(ruta)
        return ruta

    def existe(self, ruta):
        return ruta in self.archivos

    def ruta_en_disco(self, ruta):
        return ruta


ANA, LUIS, ADMIN = Actor(1, False), Actor(2, False), Actor(9, True)
DATOS = {"cantidad": 1000, "metodo_pago": "transferencia", "requiere_factura": False, "factura_nombre": "",
         "factura_identificacion": "", "factura_email": "", "ubicacion_entrega": "Papallacta, vía a Baeza km 3",
         "latitud": -0.3786, "longitud": -78.1427}


class PruebasServicioReservas(SimpleTestCase):
    def setUp(self):
        self.lotes = RepositorioLotesMemoria()
        self.lote = self.lotes.crear({"codigo": "LOTE-1", "producto": "Ova", "origen": "España", "cantidad_total": 5000,
                                      "precio_unitario": Decimal("0.045"), "fecha_importacion": date(2026, 12, 1),
                                      "fecha_llegada_estimada": date(2026, 12, 15), "estado": "planificado", "doc_sanitaria": ""})
        self.almacen = AlmacenMemoria()
        self.servicio = ServicioReservas(RepositorioReservasMemoria(self.lotes), self.lotes, self.almacen)

    def crear(self, actor=ANA, **cambios):
        return self.servicio.crear(actor, {**DATOS, "lote_id": self.lote.id, **cambios})

    def test_el_servidor_calcula_el_total(self):
        self.assertEqual(self.crear().total, Decimal("45.00"))

    def test_no_se_reservan_mas_ovas_de_las_disponibles(self):
        self.crear(cantidad=4000)
        with self.assertRaises(SinOvasSuficientes):
            self.crear(cantidad=1001)

    def test_la_reserva_ajena_no_existe_para_otro_negociante(self):
        reserva = self.crear()
        with self.assertRaises(ReservaNoEncontrada):
            self.servicio.obtener(LUIS, reserva.id)
        self.assertEqual(self.servicio.listar(LUIS), [])
        self.assertEqual(len(self.servicio.listar(ADMIN)), 1)

    def test_el_negociante_no_puede_confirmar_su_reserva(self):
        reserva = self.crear()
        self.assertEqual(self.servicio.actualizar(ANA, reserva.id, {**DATOS, "estado": "confirmada"}).estado, "pendiente")

    def test_admin_no_confirma_transferencia_sin_comprobante_y_si_con_comprobante(self):
        reserva = self.crear()
        with self.assertRaises(FaltaComprobante):
            self.servicio.actualizar(ADMIN, reserva.id, {**DATOS, "estado": "confirmada"})
        ruta = self.servicio.subir_comprobante(ANA, reserva.id, SimpleNamespace(name="c.png"))
        self.servicio.vincular_comprobante(ANA, reserva.id, ruta)
        self.assertEqual(self.servicio.actualizar(ADMIN, reserva.id, {**DATOS, "estado": "confirmada"}).estado, "confirmada")

    def test_cancelar_libera_las_ovas(self):
        reserva = self.crear(cantidad=5000)
        self.servicio.actualizar(ANA, reserva.id, {**DATOS, "cantidad": 5000, "estado": "cancelada"})
        self.assertEqual(self.lotes.disponible(self.lote.id), 5000)
