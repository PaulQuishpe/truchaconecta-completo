"""Errores propios del módulo de reservas."""
from apps.nucleo.excepciones import AccesoDenegado, NoEncontrado, ReglaIncumplida


class ReservaNoEncontrada(NoEncontrado):
    """No existe O es de otro negociante: a propósito no se distingue (no se filtra información)."""

    mensaje = "La reserva no existe."


class SinOvasSuficientes(ReglaIncumplida):
    mensaje = "No hay ovas suficientes disponibles en el lote."


class ReservaNoEditable(ReglaIncumplida):
    mensaje = "Solo se pueden modificar reservas pendientes."


class FaltaComprobante(ReglaIncumplida):
    mensaje = "No se puede confirmar la reserva sin el comprobante de pago."


class ComprobanteInvalido(ReglaIncumplida):
    mensaje = "El comprobante no es válido."


class EliminacionNoPermitida(AccesoDenegado):
    mensaje = "Solo puedes eliminar tus reservas pendientes."


class ComprobanteAjeno(AccesoDenegado):
    mensaje = "No tienes acceso a este comprobante."
