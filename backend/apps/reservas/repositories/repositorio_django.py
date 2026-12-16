"""Repositorio real de reservas (ORM de Django)."""
from apps.nucleo.persistencia import traducir_errores
from apps.reservas.interfaces import RepositorioReservas
from apps.reservas.models import Reserva


def _base():
    # select_related trae lote, usuario y perfil en la MISMA consulta (evita N consultas extra).
    return Reserva.objects.select_related("lote", "usuario", "usuario__perfil")


class RepositorioReservasDjango(RepositorioReservas):
    def listar(self, usuario_id=None):
        with traducir_errores():
            consulta = _base()
            if usuario_id is not None:
                # PRIVACIDAD: el negociante solo recibe las suyas.
                consulta = consulta.filter(usuario_id=usuario_id)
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
