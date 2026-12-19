"""Repositorios EN MEMORIA: cumplen el mismo contrato que los reales (principio L)."""
import uuid
from types import SimpleNamespace

from apps.lotes.interfaces import RepositorioLotes


class RepositorioLotesMemoria(RepositorioLotes):
    def __init__(self):
        self.lotes = {}
        self.reservado = {}  # lote_id -> {reserva_id: cantidad}

    def _con_disponible(self, lote):
        lote.reservado = sum(self.reservado.get(lote.id, {}).values())
        lote.disponible = max(0, lote.cantidad_total - lote.reservado)
        return lote

    def listar(self, texto=None, estado=None):
        resultado = [
            l for l in self.lotes.values()
            if (not texto or texto.lower() in l.codigo.lower() or texto.lower() in l.producto.lower())
            and (not estado or l.estado == estado)
        ]
        return [self._con_disponible(l) for l in sorted(resultado, key=lambda l: l.codigo)]

    def obtener_por_id(self, lote_id):
        lote = self.lotes.get(lote_id)
        return self._con_disponible(lote) if lote else None

    def existe_codigo(self, codigo, excluir_id=None):
        return any(l.codigo.upper() == codigo.upper() and l.id != excluir_id for l in self.lotes.values())

    def tiene_reservas(self, lote_id):
        return bool(self.reservado.get(lote_id))

    def disponible(self, lote_id, excluir_reserva_id=None):
        lote = self.lotes.get(lote_id)
        usado = sum(c for r, c in self.reservado.get(lote_id, {}).items() if r != excluir_reserva_id)
        return max(0, lote.cantidad_total - usado) if lote else 0

    def siguiente_codigo(self, anio):
        n = sum(1 for l in self.lotes.values() if l.codigo.startswith(f"ALV-{anio}-")) + 1
        return f"ALV-{anio}-{n:03d}"

    def crear(self, datos):
        datos = {"estado": "abierta", "producto": "Alevín de trucha arcoíris", "cantidad_minima": 1, "punto_retiro": "", **datos}
        lote = SimpleNamespace(id=uuid.uuid4(), foto=None, importacion_id=datos.pop("importacion_id", None), **datos)
        self.lotes[lote.id] = lote
        return self._con_disponible(lote)

    def actualizar(self, lote, datos):
        for campo, valor in datos.items():
            setattr(lote, campo, valor)
        return self._con_disponible(lote)

    def eliminar(self, lote):
        del self.lotes[lote.id]

    def guardar_foto(self, lote, archivo):
        lote.foto = archivo.name
        return lote

    def bloquear(self, lote_id):
        return self.lotes.get(lote_id)


class ImportacionesMemoria:
    """Lo mínimo que el servicio de ventas usa del repositorio de importaciones."""

    def __init__(self, ventas: RepositorioLotesMemoria):
        self.importaciones = {}
        self.ventas = ventas

    def agregar(self, capacidad):
        imp = SimpleNamespace(id=uuid.uuid4(), capacidad_venta=capacidad)
        self.importaciones[imp.id] = imp
        return imp

    def obtener_por_id(self, importacion_id):
        return self.importaciones.get(importacion_id)

    def asignado(self, importacion_id, excluir_venta_id=None):
        return sum(
            v.cantidad_total for v in self.ventas.lotes.values() if v.importacion_id == importacion_id and v.id != excluir_venta_id
        )


class NotificadorMemoria:
    def __init__(self):
        self.nuevas = []
        self.avisos = []

    def nueva_venta(self, lote):
        self.nuevas.append(lote.codigo)

    def aviso_reserva(self, usuario_id, titulo, cuerpo, lote_id=None):
        self.avisos.append((usuario_id, titulo))
