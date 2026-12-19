"""Errores propios del módulo de ventas de alevines (heredan de los compartidos)."""
from apps.nucleo.excepciones import Conflicto, ErrorValidacion, NoEncontrado


class LoteNoEncontrado(NoEncontrado):
    mensaje = "La venta de alevines no existe."


class CodigoDuplicado(Conflicto):
    """409 que además se pinta junto a la casilla "codigo" de la app."""

    mensaje = "Ya existe una venta con ese código."
    campo = "codigo"


class LoteConReservas(Conflicto):
    mensaje = "No se puede eliminar: la venta tiene reservas registradas."


class SinAlevinesEnImportacion(ErrorValidacion):
    def __init__(self, quedan):
        super().__init__({"cantidadTotal": [f"Solo quedan {quedan:,} alevines disponibles para vender en esa importación.".replace(",", ".")]})
