"""Errores propios del módulo de lotes (heredan de los compartidos: el manejador ya los traduce)."""
from apps.nucleo.excepciones import Conflicto, NoEncontrado


class LoteNoEncontrado(NoEncontrado):
    mensaje = "El lote no existe."


class CodigoDuplicado(Conflicto):
    """409 que además se pinta junto a la casilla "codigo" de la app."""

    mensaje = "Ya existe un lote con ese código."
    campo = "codigo"


class LoteConReservas(Conflicto):
    mensaje = "No se puede eliminar: el lote tiene reservas registradas."
