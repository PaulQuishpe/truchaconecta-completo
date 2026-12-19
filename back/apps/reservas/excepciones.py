"""Errores propios del módulo de reservas."""
from apps.nucleo.excepciones import AccesoDenegado, ErrorValidacion, NoEncontrado, ReglaIncumplida


class ReservaNoEncontrada(NoEncontrado):
    """No existe O es de otro criadero: a propósito no se distingue (no se filtra información)."""

    mensaje = "La reserva no existe."


class SinOvasSuficientes(ReglaIncumplida):
    mensaje = "No hay alevines suficientes disponibles en esta venta."


class VentaCerrada(ReglaIncumplida):
    mensaje = "Esta venta ya no recibe reservas."


class ReservaNoEditable(ReglaIncumplida):
    mensaje = "Ya confirmaste esta reserva: la cantidad ya no se cambia (sí puedes cancelarla)."


class ReservaNoCancelable(ReglaIncumplida):
    mensaje = "Tus alevines ya van en camino o fueron entregados: la reserva ya no se puede cancelar."


class FaltaComprobante(ReglaIncumplida):
    mensaje = "Con transferencia o anticipo, adjunta primero el comprobante de pago."


class ComprobanteInvalido(ReglaIncumplida):
    mensaje = "El comprobante no es válido."


class EliminacionNoPermitida(AccesoDenegado):
    mensaje = "Solo puedes eliminar tus reservas pendientes."


class ComprobanteAjeno(AccesoDenegado):
    mensaje = "No tienes acceso a este comprobante."


class CantidadBajoMinimo(ErrorValidacion):
    def __init__(self, minimo):
        super().__init__({"cantidad": [f"El mínimo por reserva es {minimo:,} alevines.".replace(",", ".")]})


class EstadoNoPermitido(ReglaIncumplida):
    mensaje = "Ese cambio de estado no está permitido."


class PagoInvalido(ErrorValidacion):
    def __init__(self, mensaje):
        super().__init__({"monto": [mensaje]})
