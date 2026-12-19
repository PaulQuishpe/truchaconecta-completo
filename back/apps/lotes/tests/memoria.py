"""Repositorio de lotes EN MEMORIA: cumple el mismo contrato que el real (principio L)."""
import uuid
from types import SimpleNamespace

from apps.lotes.interfaces import RepositorioLotes


class RepositorioLotesMemoria(RepositorioLotes):
    def __init__(self):
        self.lotes = {}
        self.reservado = {}  # lote_id -> {reserva_id: cantidad}

    def _con_disponible(self, lote):
        lote.disponible = lote.cantidad_total - sum(self.reservado.get(lote.id, {}).values())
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
        return lote.cantidad_total - usado if lote else 0

    def crear(self, datos):
        lote = SimpleNamespace(id=uuid.uuid4(), foto=None, **datos)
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
