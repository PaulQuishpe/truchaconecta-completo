"""Errores del negocio compartidos por todos los módulos.

IDEA CENTRAL (principio S de SOLID)
El servicio y el repositorio NO saben qué es HTTP. Cuando algo sale mal lanzan uno de
estos errores con un mensaje claro. UNA sola función (manejador_errores.py) traduce cada
error a un código HTTP.

JERARQUÍA (de lo general a lo particular)
    ErrorAplicacion
      ├── ErrorValidacion   -> HTTP 400 (los datos no cumplen una regla, con detalle por campo)
      ├── ReglaIncumplida   -> HTTP 400 (una regla del negocio sin campo concreto)
      ├── AccesoDenegado    -> HTTP 403 (la persona no tiene ese permiso)
      ├── NoEncontrado      -> HTTP 404 (el recurso no existe o no es tuyo)
      ├── Conflicto         -> HTTP 409 (choca con algo que ya existe)
      └── ErrorPersistencia -> HTTP 503 (la base de datos no responde)
"""


class ErrorAplicacion(Exception):
    """Error base: todos los demás heredan de él."""

    mensaje = "Ocurrió un error."

    def __init__(self, mensaje=None):
        # Si no se indica un mensaje, se usa el mensaje por defecto de la clase.
        super().__init__(mensaje or self.mensaje)


class ErrorValidacion(ErrorAplicacion):
    """Los datos recibidos incumplen una regla de negocio (por ejemplo, contraseña débil).

    "campos" es un diccionario {campo: [mensajes]} con el MISMO formato que usa DRF al validar,
    para que la app móvil pinte cada mensaje junto a su casilla.
    """

    def __init__(self, campos):
        super().__init__("Datos no válidos.")
        self.campos = campos


class ReglaIncumplida(ErrorAplicacion):
    """Una regla del negocio que no pertenece a un solo campo (por ejemplo, "no hay ovas suficientes")."""

    mensaje = "La operación no cumple las reglas del negocio."


class AccesoDenegado(ErrorAplicacion):
    """La persona está identificada pero no tiene permiso para esa acción."""

    mensaje = "No tienes permiso para realizar esta acción."


class NoEncontrado(ErrorAplicacion):
    """El recurso pedido no existe, o existe pero pertenece a otro usuario."""

    mensaje = "El recurso solicitado no existe."


class Conflicto(ErrorAplicacion):
    """La operación choca con algo que ya existe (por ejemplo, un código repetido).

    "campo" (opcional) indica en qué casilla se debe mostrar el mensaje.
    """

    mensaje = "La operación entra en conflicto con un dato existente."
    campo = None


class ErrorPersistencia(ErrorAplicacion):
    """La base de datos (o el disco de fotos) no respondió o rechazó la operación."""

    mensaje = "No fue posible acceder a la base de datos."
