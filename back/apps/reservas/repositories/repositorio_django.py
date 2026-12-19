"""Repositorio real de reservas (ORM de Django)."""
from decimal import Decimal

from django.db.models import Count, Q, Sum, Value
from django.db.models.functions import Coalesce

from apps.cuentas.models import Perfil
from apps.importaciones.models import Importacion
from apps.lotes.models import Lote
from apps.nucleo.persistencia import traducir_errores
from apps.reservas.interfaces import RepositorioReservas
from apps.reservas.models import Reserva


def _base():
    # select_related trae venta, importación, usuario y perfil en la MISMA consulta (evita N consultas).
    return Reserva.objects.select_related("lote", "lote__importacion", "usuario", "usuario__perfil")


class RepositorioReservasDjango(RepositorioReservas):
    def listar(self, usuario_id=None, lote_id=None):
        with traducir_errores():
            consulta = _base()
            if usuario_id is not None:
                # PRIVACIDAD: el criadero solo recibe las suyas.
                consulta = consulta.filter(usuario_id=usuario_id)
            if lote_id is not None:
                consulta = consulta.filter(lote_id=lote_id)
            return list(consulta)

    def obtener_por_id(self, reserva_id):
        with traducir_errores():
            return _base().filter(id=reserva_id).first()

    def crear(self, usuario_id, lote, datos):
        with traducir_errores():
            reserva = Reserva.objects.create(usuario_id=usuario_id, lote=lote, **datos)
            return self.obtener_por_id(reserva.id)

    def actualizar(self, reserva, datos):
        with traducir_errores():
            for campo, valor in datos.items():
                setattr(reserva, campo, valor)
            reserva.save()
            return self.obtener_por_id(reserva.id)

    def eliminar(self, reserva):
        with traducir_errores():
            reserva.delete()

    def guardar_comprobante(self, reserva, ruta):
        with traducir_errores():
            reserva.comprobante = ruta
            reserva.save(update_fields=["comprobante", "actualizado_en"])
            return self.obtener_por_id(reserva.id)

    def activas_de_venta(self, lote_id):
        with traducir_errores():
            return list(_base().filter(lote_id=lote_id).exclude(estado="cancelada"))

    def entregadas_de(self, usuario_id, anio):
        with traducir_errores():
            return list(
                _base().filter(usuario_id=usuario_id, estado="entregada", entregada_en__year=anio).order_by("-entregada_en")
            )

    def resumen_ventas(self, desde, hasta, usuario_id=None):
        with traducir_errores():
            filtro = ~Q(reservas__estado="cancelada")
            if usuario_id:
                filtro &= Q(reservas__usuario_id=usuario_id)
            entregada = filtro & Q(reservas__estado="entregada")
            lotes = (
                Lote.objects.filter(fecha_entrega__range=(desde, hasta))
                .select_related("importacion")
                .annotate(
                    vendidos=Coalesce(Sum("reservas__cantidad", filter=filtro), Value(0)),
                    entregados=Coalesce(Sum("reservas__cantidad", filter=entregada), Value(0)),
                    num_entregas=Count("reservas", filter=entregada),
                    total_vendido=Coalesce(Sum("reservas__total", filter=filtro), Value(Decimal("0"))),
                    cobrado=Coalesce(Sum("reservas__monto_pagado", filter=filtro), Value(Decimal("0"))),
                )
                .order_by("-fecha_entrega")
            )
            if usuario_id:
                lotes = lotes.filter(reservas__usuario_id=usuario_id).distinct()
            ventas = [
                {
                    "id": l.id, "codigo": l.codigo, "talla": l.talla, "estado": l.estado, "fecha_entrega": l.fecha_entrega,
                    "importacion": l.importacion.codigo if l.importacion else "", "cantidad_total": l.cantidad_total,
                    "vendidos": l.vendidos, "entregados": l.entregados, "entregas": l.num_entregas,
                    "cobrado": l.cobrado, "saldo": l.total_vendido - l.cobrado,
                    "mortalidad_porcentaje": l.importacion.mortalidad_porcentaje if l.importacion else None,
                }
                for l in lotes
            ]
            ids = {l.importacion_id for l in lotes if l.importacion_id}
            importaciones = list(Importacion.objects.filter(id__in=ids).values("cantidad_ovas", "alevines_obtenidos"))
            return ventas, importaciones

    def criaderos(self):
        with traducir_errores():
            return list(
                Perfil.objects.filter(rol=Perfil.Rol.NEGOCIANTE).order_by("negocio", "nombre")
                .values("usuario_id", "nombre", "negocio")
            )
