"""Lógica de negocio de los avisos a los criaderos.

Cada aviso se guarda en la BANDEJA de la app (siempre) y además se manda como notificación PUSH
al celular (si el usuario registró uno). Así nadie se queda sin enterarse aunque falle el push.

Cuándo se avisa:
  1. El administrador publica una venta de alevines      -> a todos los criaderos.
  2. 15 días antes de la entrega (comando diario)        -> a quien tiene la reserva PENDIENTE.
  3. El administrador registra un pago o cambia el estado -> al dueño de la reserva.
"""
from apps.avisos.interfaces import EnviadorPush, RepositorioAvisos
from apps.nucleo.excepciones import NoEncontrado


def miles(n):
    return f"{n:,}".replace(",", ".")


def dinero(valor):
    """1500.5 -> "$1.500,50" (formato de Ecuador)."""
    entero, decimales = f"{valor:.2f}".split(".")
    return f"${miles(int(entero))},{decimales}"


def precio(valor):
    """0.15 -> "$0,15"; 0.045 -> "$0,045"."""
    texto = f"{valor:.4f}".rstrip("0")
    entero, dec = texto.split(".")
    return f"${entero},{dec.ljust(2, '0')}"


def fecha_corta(fecha):
    meses = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"]
    return f"{fecha.day} {meses[fecha.month - 1]} {fecha.year}"


class ServicioAvisos:
    def __init__(self, repositorio: RepositorioAvisos, push: EnviadorPush):
        self._repo = repositorio
        self._push = push

    # ------------------------------------------------------------ envío
    def _avisar(self, usuario_ids, tipo, titulo, cuerpo, lote_id=None):
        usuario_ids = list(usuario_ids)
        if not usuario_ids:
            return 0
        self._repo.crear(usuario_ids, tipo, titulo, cuerpo, lote_id)
        self._push.enviar(self._repo.tokens(usuario_ids), titulo, cuerpo, {"tipo": tipo, "loteId": str(lote_id or "")})
        return len(usuario_ids)

    def nueva_venta(self, lote):
        """El administrador publicó una venta: se avisa a TODOS los criaderos."""
        talla = f" de {lote.talla}" if lote.talla else ""
        cuerpo = (
            f"{lote.codigo} · {miles(lote.cantidad_total)} alevines{talla} a {precio(lote.precio_unitario)} c/u. "
            f"Entrega tentativa {fecha_corta(lote.fecha_entrega)}. Reserva desde la pestaña «Alevines»."
        )
        return self._avisar(self._repo.ids_criaderos(), "nueva_venta", "Nuevos alevines disponibles 🐟", cuerpo, lote.id)

    def aviso_reserva(self, usuario_id, titulo, cuerpo, lote_id=None):
        """Un cambio en la reserva de un criadero (pago registrado, en camino, entregada)."""
        return self._avisar([usuario_id], "reserva", titulo, cuerpo, lote_id)

    def enviar_recordatorios(self, hoy):
        """15 días antes de la entrega: pide confirmar a quien aún no confirmó. Devuelve cuántos avisó."""
        total = 0
        for lote in self._repo.ventas_para_recordar(hoy):
            cuerpo = (
                f"Faltan {max(0, (lote.fecha_entrega - hoy).days)} días para la entrega de {lote.codigo} "
                f"({fecha_corta(lote.fecha_entrega)}). Confirma fecha, lugar y forma de pago para no perder prioridad."
            )
            total += self._avisar(self._repo.ids_con_reserva_pendiente(lote.id), "confirmar", "Confirma tu reserva", cuerpo, lote.id)
            self._repo.marcar_recordada(lote.id)
        return total

    # ------------------------------------------------------------ bandeja
    def listar(self, actor):
        return self._repo.listar(actor.id)

    def marcar_leido(self, actor, aviso_id):
        if not self._repo.marcar_leido(actor.id, aviso_id):
            raise NoEncontrado("El aviso no existe.")

    def marcar_todos(self, actor):
        self._repo.marcar_todos(actor.id)

    def registrar_dispositivo(self, actor, token):
        self._repo.registrar_token(actor.id, token)

    def olvidar_dispositivo(self, token):
        self._repo.borrar_token(token)
