"""Pruebas UNITARIAS del servicio de reservas (repositorios en memoria, fecha fija)."""
import uuid
from datetime import date, datetime, timedelta, timezone
from decimal import Decimal
from types import SimpleNamespace

from django.test import SimpleTestCase

from apps.lotes.tests.memoria import NotificadorMemoria, RepositorioLotesMemoria
from apps.nucleo.actor import Actor
from apps.nucleo.excepciones import AccesoDenegado, ErrorValidacion
from apps.reservas.excepciones import (
    CantidadBajoMinimo,
    EstadoNoPermitido,
    FaltaComprobante,
    PagoInvalido,
    ReservaNoCancelable,
    ReservaNoEditable,
    ReservaNoEncontrada,
    SinOvasSuficientes,
    VentaCerrada,
)
from apps.reservas.interfaces import AlmacenComprobantes, RepositorioReservas
from apps.reservas.services import ServicioReservas
from apps.reservas.services.servicio_reservas import repartir


class RepositorioReservasMemoria(RepositorioReservas):
    def __init__(self, lotes: RepositorioLotesMemoria, reloj):
        self.reservas = {}
        self.lotes = lotes
        self.reloj = reloj

    def _sincronizar(self, r):
        self.lotes.reservado.setdefault(r.lote_id, {})[r.id] = 0 if r.estado == "cancelada" else r.cantidad
        r.saldo = r.total - r.monto_pagado

    def listar(self, usuario_id=None, lote_id=None):
        return [r for r in self.reservas.values() if (usuario_id is None or r.usuario_id == usuario_id) and (lote_id is None or r.lote_id == lote_id)]

    def obtener_por_id(self, reserva_id):
        return self.reservas.get(reserva_id)

    def crear(self, usuario_id, lote, datos):
        r = SimpleNamespace(id=uuid.uuid4(), usuario_id=usuario_id, lote_id=lote.id, lote=lote, estado="pendiente",
                            fecha_entrega_estimada=None, comprobante="", confirmada_en=None, creado_en=self.reloj(),
                            monto_pagado=Decimal("0"), entregada_en=None, **datos)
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

    def activas_de_venta(self, lote_id):
        return [r for r in self.reservas.values() if r.lote_id == lote_id and r.estado != "cancelada"]

    def entregadas_de(self, usuario_id, anio):
        return [r for r in self.reservas.values() if r.usuario_id == usuario_id and r.estado == "entregada" and r.entregada_en.year == anio]

    def resumen_ventas(self, desde, hasta, usuario_id=None):
        return [], []

    def criaderos(self):
        return []


class AlmacenMemoria(AlmacenComprobantes):
    def guardar(self, usuario_id, reserva_id, archivo):
        return f"{usuario_id}/{reserva_id}-1.png"

    def existe(self, ruta):
        return True

    def abrir(self, ruta):
        return ruta


ADMIN, ANA, LUIS = Actor(1, True), Actor(2, False), Actor(3, False)


class PruebasServicioReservas(SimpleTestCase):
    def setUp(self):
        self.instante = datetime(2026, 12, 1, 8, 0, tzinfo=timezone.utc)
        reloj = lambda: self.instante  # noqa: E731
        self.lotes = RepositorioLotesMemoria()
        self.repo = RepositorioReservasMemoria(self.lotes, reloj)
        self.avisos = NotificadorMemoria()
        self.servicio = ServicioReservas(self.repo, self.lotes, AlmacenMemoria(), notificador=self.avisos,
                                         reloj=reloj, hoy=lambda: date(2026, 12, 1))
        self.venta = self.lotes.crear({"codigo": "ALV-1", "cantidad_total": 50000, "cantidad_minima": 1000,
                                       "precio_unitario": Decimal("0.15"), "fecha_entrega": date(2027, 2, 1),
                                       "punto_retiro": "Bodega Papallacta"})

    def reservar(self, actor=ANA, cantidad=10000):
        self.instante += timedelta(minutes=1)
        return self.servicio.crear(actor, {"lote_id": self.venta.id, "cantidad": cantidad})

    def confirmar(self, actor, reserva, **cambios):
        self.instante += timedelta(minutes=1)
        datos = {"forma_entrega": "domicilio", "metodo_pago": "contra_entrega", "ubicacion_entrega": "Vía Papallacta km 12"}
        return self.servicio.confirmar(actor, reserva.id, {**datos, **cambios})

    def test_reserva_aparta_alevines_y_el_servidor_calcula_el_total(self):
        r = self.reservar(cantidad=10000)
        self.assertEqual((r.total, r.estado, r.prioridad), (Decimal("1500.00"), "pendiente", 1))
        self.assertEqual(self.lotes.disponible(self.venta.id), 40000)

    def test_minimo_disponible_y_venta_cerrada(self):
        with self.assertRaises(CantidadBajoMinimo):
            self.reservar(cantidad=500)
        with self.assertRaises(SinOvasSuficientes):
            self.reservar(cantidad=60000)
        self.venta.estado = "cerrada"
        with self.assertRaises(VentaCerrada):
            self.reservar()

    def test_el_admin_no_reserva(self):
        with self.assertRaises(AccesoDenegado):
            self.reservar(actor=ADMIN)

    def test_cambia_cantidad_solo_antes_de_confirmar_pero_cancela_tambien_confirmada(self):
        r = self.reservar()
        self.assertEqual(self.servicio.modificar(ANA, r.id, {"cantidad": 20000}).total, Decimal("3000.00"))
        self.confirmar(ANA, r)
        with self.assertRaises(ReservaNoEditable):
            self.servicio.modificar(ANA, r.id, {"cantidad": 15000})
        self.assertEqual(self.servicio.modificar(ANA, r.id, {"estado": "cancelada"}).estado, "cancelada")

    def test_en_camino_ya_no_se_cancela_y_el_admin_no_cancela(self):
        r = self.reservar()
        self.confirmar(ANA, r)
        with self.assertRaises(EstadoNoPermitido):
            self.servicio.modificar(ADMIN, r.id, {"estado": "cancelada"})
        self.servicio.modificar(ADMIN, r.id, {"estado": "en_camino"})
        with self.assertRaises(ReservaNoCancelable):
            self.servicio.modificar(ANA, r.id, {"estado": "cancelada"})

    def test_cancelar_devuelve_los_alevines_al_stock(self):
        r = self.reservar(cantidad=30000)
        self.servicio.modificar(ANA, r.id, {"estado": "cancelada"})
        self.assertEqual(self.lotes.disponible(self.venta.id), 50000)

    def test_la_reserva_ajena_no_existe_para_otro_criadero(self):
        r = self.reservar()
        with self.assertRaises(ReservaNoEncontrada):
            self.servicio.obtener(LUIS, r.id)

    def test_confirmar_con_transferencia_exige_comprobante(self):
        r = self.reservar()
        with self.assertRaises(FaltaComprobante):
            self.confirmar(ANA, r, metodo_pago="transferencia")
        self.servicio.vincular_comprobante(ANA, r.id, self.servicio.subir_comprobante(ANA, r.id, None))
        self.assertEqual(self.confirmar(ANA, r, metodo_pago="transferencia").estado, "confirmada")

    def test_retiro_usa_el_punto_del_importador_y_domicilio_exige_direccion(self):
        r = self.reservar()
        with self.assertRaises(ErrorValidacion) as error:
            self.confirmar(ANA, r, ubicacion_entrega="corta")
        self.assertIn("ubicacionEntrega", error.exception.campos)
        confirmada = self.confirmar(ANA, r, forma_entrega="retiro")
        self.assertEqual((confirmada.ubicacion_entrega, confirmada.fecha_entrega_estimada), ("Bodega Papallacta", date(2027, 2, 1)))

    def test_prioridad_confirmados_primero_y_reparto_por_mortalidad(self):
        ana = self.reservar(ANA, 20000)          # reservó primero
        luis = self.reservar(LUIS, 20000)        # reservó después...
        self.confirmar(LUIS, luis)               # ...pero confirmó
        self.assertEqual((self.servicio.obtener(LUIS, luis.id).prioridad, self.servicio.obtener(ANA, ana.id).prioridad), (1, 2))
        self.venta.cantidad_total = 30000        # mortalidad: quedan 30.000
        _, filas = self.servicio.entregas(ADMIN, self.venta.id)
        self.assertEqual([(f["reserva"].usuario_id, f["asignado"], f["cobertura"]) for f in filas],
                         [(3, 20000, "completa"), (2, 10000, "parcial")])

    def test_pagos_del_admin_y_aviso_al_criadero(self):
        r = self.reservar(cantidad=10000)  # $1.500
        self.confirmar(ANA, r)
        self.assertEqual(self.servicio.registrar_pago(ADMIN, r.id, Decimal("750")).saldo, Decimal("750.00"))
        with self.assertRaises(PagoInvalido):
            self.servicio.registrar_pago(ADMIN, r.id, Decimal("800"))
        with self.assertRaises(AccesoDenegado):
            self.servicio.registrar_pago(ANA, r.id, Decimal("10"))
        self.assertIn((2, "Pago registrado"), self.avisos.avisos)

    def test_estados_del_admin_y_historial_de_compras(self):
        r = self.reservar(cantidad=10000)
        with self.assertRaises(EstadoNoPermitido):
            self.servicio.modificar(ADMIN, r.id, {"estado": "en_camino"})  # aún no confirma
        self.confirmar(ANA, r)
        self.servicio.modificar(ADMIN, r.id, {"estado": "en_camino"})
        self.servicio.modificar(ADMIN, r.id, {"estado": "entregada"})
        historial = self.servicio.historial_compras(ANA, 2026)
        self.assertEqual((historial["alevines"], historial["gastado"], len(historial["compras"])), (10000, Decimal("1500.00"), 1))

    def test_repartir_sin_reservas(self):
        self.assertEqual(repartir(100, []), [])
