"""Repositorio real de avisos (ORM de Django)."""
from datetime import timedelta

from apps.avisos.interfaces import RepositorioAvisos
from apps.avisos.models import Aviso, DispositivoPush
from apps.cuentas.models import Perfil
from apps.lotes.models import Lote
from apps.nucleo.persistencia import traducir_errores


class RepositorioAvisosDjango(RepositorioAvisos):
    def ids_criaderos(self):
        with traducir_errores():
            return list(Perfil.objects.filter(rol=Perfil.Rol.NEGOCIANTE).values_list("usuario_id", flat=True))

    def crear(self, usuario_ids, tipo, titulo, cuerpo, lote_id=None):
        with traducir_errores():
            Aviso.objects.bulk_create(
                [Aviso(usuario_id=u, tipo=tipo, titulo=titulo, cuerpo=cuerpo, lote_id=lote_id) for u in usuario_ids]
            )

    def listar(self, usuario_id):
        with traducir_errores():
            return list(Aviso.objects.filter(usuario_id=usuario_id).select_related("lote")[:100])

    def marcar_leido(self, usuario_id, aviso_id):
        with traducir_errores():
            return Aviso.objects.filter(id=aviso_id, usuario_id=usuario_id).update(leido=True) > 0

    def marcar_todos(self, usuario_id):
        with traducir_errores():
            Aviso.objects.filter(usuario_id=usuario_id, leido=False).update(leido=True)

    def tokens(self, usuario_ids):
        with traducir_errores():
            return list(DispositivoPush.objects.filter(usuario_id__in=list(usuario_ids)).values_list("token", flat=True))

    def registrar_token(self, usuario_id, token):
        with traducir_errores():
            DispositivoPush.objects.update_or_create(token=token, defaults={"usuario_id": usuario_id})

    def borrar_token(self, token):
        with traducir_errores():
            DispositivoPush.objects.filter(token=token).delete()

    def ventas_para_recordar(self, hoy):
        with traducir_errores():
            limite = hoy + timedelta(days=Lote.DIAS_CONFIRMACION)
            return list(
                Lote.objects.filter(estado=Lote.Estado.ABIERTA, recordatorio_enviado=False, fecha_entrega__lte=limite)
            )

    def ids_con_reserva_pendiente(self, lote_id):
        with traducir_errores():
            return list(
                Lote.objects.get(id=lote_id).reservas.filter(estado="pendiente").values_list("usuario_id", flat=True).distinct()
            )

    def marcar_recordada(self, lote_id):
        with traducir_errores():
            Lote.objects.filter(id=lote_id).update(recordatorio_enviado=True)
