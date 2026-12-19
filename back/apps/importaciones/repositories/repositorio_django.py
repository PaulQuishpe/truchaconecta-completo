"""Repositorio real de importaciones (ORM de Django + carpeta privada de documentos)."""
import uuid

from django.core.files.base import ContentFile
from django.db.models import Count, DecimalField, IntegerField, OuterRef, Q, Subquery, Sum, Value
from django.db.models.functions import Coalesce

from apps.importaciones.interfaces import RepositorioImportaciones
from apps.importaciones.models import DocumentoImportacion, Importacion
from apps.lotes.models import Lote
from apps.nucleo.archivos import almacen
from apps.nucleo.persistencia import traducir_errores
from apps.reservas.models import Reserva

EXTENSIONES = {"application/pdf": ".pdf", "image/jpeg": ".jpg", "image/png": ".png"}


def _suma_reservas(campo, salida, **filtro_venta):
    """Subconsulta: suma de un campo de las reservas NO canceladas de las ventas de la importación."""
    consulta = (
        Reserva.objects.filter(lote__importacion=OuterRef("pk"), **filtro_venta).exclude(estado="cancelada")
        .values("lote__importacion").annotate(s=Sum(campo)).values("s")
    )
    return Coalesce(Subquery(consulta, output_field=salida), Value(0, output_field=salida))


def _con_cifras():
    return Importacion.objects.annotate(
        num_ventas=Count("ventas", distinct=True),
        # Regla: una venta ABIERTA ocupa toda su cantidad; una CERRADA solo lo que se reservó
        # (los alevines que nadie reservó vuelven a la importación para otra venta).
        a_la_venta=Coalesce(Sum("ventas__cantidad_total", filter=Q(ventas__estado=Lote.Estado.ABIERTA)), Value(0))
        + _suma_reservas("cantidad", IntegerField(), lote__estado=Lote.Estado.CERRADA),
        reservados=_suma_reservas("cantidad", IntegerField()),
        vendido=_suma_reservas("total", DecimalField(max_digits=14, decimal_places=2)),
        cobrado=_suma_reservas("monto_pagado", DecimalField(max_digits=14, decimal_places=2)),
    ).prefetch_related("documentos")


class RepositorioImportacionesDjango(RepositorioImportaciones):
    def listar(self, anio=None, pais=None):
        with traducir_errores():
            consulta = _con_cifras()
            if anio:
                consulta = consulta.filter(fecha_llegada__year=anio)
            if pais:
                consulta = consulta.filter(pais__iexact=pais)
            return list(consulta)

    def obtener_por_id(self, importacion_id):
        with traducir_errores():
            return _con_cifras().filter(id=importacion_id).first()

    def siguiente_codigo(self, anio):
        with traducir_errores():
            prefijo = f"IMP-{anio}-"
            numeros = [
                int(c.rsplit("-", 1)[1]) for c in Importacion.objects.filter(codigo__startswith=prefijo).values_list("codigo", flat=True)
                if c.rsplit("-", 1)[1].isdigit()
            ]
            return f"{prefijo}{(max(numeros, default=0) + 1):02d}"

    def asignado(self, importacion_id, excluir_venta_id=None):
        with traducir_errores():
            ventas = Lote.objects.filter(importacion_id=importacion_id)
            if excluir_venta_id:
                ventas = ventas.exclude(id=excluir_venta_id)
            abiertas = ventas.filter(estado=Lote.Estado.ABIERTA).aggregate(s=Sum("cantidad_total"))["s"] or 0
            reservado_en_cerradas = (
                Reserva.objects.filter(lote__in=ventas.filter(estado=Lote.Estado.CERRADA))
                .exclude(estado="cancelada").aggregate(s=Sum("cantidad"))["s"] or 0
            )
            return abiertas + reservado_en_cerradas

    def crear(self, datos):
        with traducir_errores():
            return self.obtener_por_id(Importacion.objects.create(**datos).id)

    def actualizar(self, importacion, datos):
        with traducir_errores():
            for campo, valor in datos.items():
                setattr(importacion, campo, valor)
            importacion.save()
            return self.obtener_por_id(importacion.id)

    def tiene_ventas(self, importacion_id):
        with traducir_errores():
            return Lote.objects.filter(importacion_id=importacion_id).exists()

    def eliminar(self, importacion):
        with traducir_errores():
            for documento in importacion.documentos.all():
                self.eliminar_documento(documento)
            importacion.delete()

    def ventas(self, importacion_id):
        with traducir_errores():
            reservado = Coalesce(Sum("reservas__cantidad", filter=~Q(reservas__estado="cancelada")), Value(0))
            return list(Lote.objects.filter(importacion_id=importacion_id).annotate(reservado=reservado).order_by("fecha_entrega"))

    def guardar_documento(self, importacion, nombre, tipo, contenido):
        with traducir_errores():
            relativa = f"{importacion.id}/{uuid.uuid4().hex}{EXTENSIONES.get(tipo, '.bin')}"
            relativa = almacen("documentos").save(relativa, ContentFile(contenido))
            return DocumentoImportacion.objects.create(
                importacion=importacion, nombre=nombre, ruta=relativa, tipo=tipo, tamano=len(contenido)
            )

    def obtener_documento(self, importacion_id, documento_id):
        with traducir_errores():
            return DocumentoImportacion.objects.filter(id=documento_id, importacion_id=importacion_id).first()

    def abrir_documento(self, documento):
        # El almacén nunca deja salir de su carpeta (protección contra "../").
        return almacen("documentos").open(documento.ruta, "rb")

    def eliminar_documento(self, documento):
        with traducir_errores():
            try:
                almacen("documentos").delete(documento.ruta)
            except Exception:  # noqa: BLE001 - si el archivo ya no estaba, igual se borra el registro
                pass
            documento.delete()
