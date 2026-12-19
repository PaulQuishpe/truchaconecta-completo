"""Repositorio real de lotes: cumple el contrato con el ORM de Django sobre Supabase."""
from django.db.models import F, Q, Sum, Value
from django.db.models.functions import Coalesce, Greatest

from apps.lotes.interfaces import RepositorioLotes
from apps.lotes.models import Lote
from apps.nucleo.persistencia import traducir_errores


def _con_disponible():
    """Consulta base: cada venta trae "reservado" (sin canceladas) y "disponible" = total - reservado.

    Si por mortalidad el total bajó de lo reservado, disponible queda en 0 (nunca negativo).
    """
    reservado = Coalesce(Sum("reservas__cantidad", filter=~Q(reservas__estado="cancelada")), Value(0))
    return Lote.objects.select_related("importacion").annotate(
        reservado=reservado, disponible=Greatest(F("cantidad_total") - reservado, Value(0))
    )


class RepositorioLotesDjango(RepositorioLotes):
    def listar(self, texto=None, estado=None):
        with traducir_errores():
            consulta = _con_disponible()
            if texto:
                # icontains = "contiene", sin distinguir mayúsculas. Q combina con OR (|).
                consulta = consulta.filter(
                    Q(codigo__icontains=texto) | Q(producto__icontains=texto) | Q(talla__icontains=texto)
                    | Q(importacion__pais__icontains=texto)
                )
            if estado:
                consulta = consulta.filter(estado=estado)
            # list() obliga a ejecutar la consulta aquí, dentro del control de errores.
            return list(consulta)

    def obtener_por_id(self, lote_id):
        with traducir_errores():
            return _con_disponible().filter(id=lote_id).first()

    def existe_codigo(self, codigo, excluir_id=None):
        with traducir_errores():
            consulta = Lote.objects.filter(codigo__iexact=codigo)
            if excluir_id:
                consulta = consulta.exclude(id=excluir_id)
            return consulta.exists()

    def tiene_reservas(self, lote_id):
        with traducir_errores():
            return Lote.objects.filter(id=lote_id, reservas__isnull=False).exists()

    def disponible(self, lote_id, excluir_reserva_id=None):
        with traducir_errores():
            lote = Lote.objects.filter(id=lote_id).first()
            if lote is None:
                return 0
            reservas = lote.reservas.exclude(estado="cancelada")
            if excluir_reserva_id:
                reservas = reservas.exclude(id=excluir_reserva_id)
            return max(0, lote.cantidad_total - (reservas.aggregate(total=Sum("cantidad"))["total"] or 0))

    def siguiente_codigo(self, anio):
        with traducir_errores():
            prefijo = f"ALV-{anio}-"
            numeros = [
                int(c.rsplit("-", 1)[1]) for c in Lote.objects.filter(codigo__startswith=prefijo).values_list("codigo", flat=True)
                if c.rsplit("-", 1)[1].isdigit()
            ]
            return f"{prefijo}{(max(numeros, default=0) + 1):03d}"

    def crear(self, datos):
        with traducir_errores():
            lote = Lote.objects.create(**datos)  # INSERT
            return self.obtener_por_id(lote.id)

    def actualizar(self, lote, datos):
        with traducir_errores():
            for campo, valor in datos.items():
                setattr(lote, campo, valor)
            lote.save()  # UPDATE
            return self.obtener_por_id(lote.id)

    def eliminar(self, lote):
        with traducir_errores():
            if lote.foto:
                lote.foto.delete(save=False)
            lote.delete()  # DELETE

    def guardar_foto(self, lote, archivo):
        """Guarda la foto nueva y borra la anterior para no acumular archivos huérfanos."""
        with traducir_errores():
            if lote.foto:
                lote.foto.delete(save=False)
            lote.foto.save(archivo.name, archivo, save=True)
            return self.obtener_por_id(lote.id)

    def bloquear(self, lote_id):
        with traducir_errores():
            # select_for_update: otra transacción que quiera reservar este lote espera su turno.
            return Lote.objects.select_for_update().filter(id=lote_id).first()
