/**
 * Error de un periférico con un mensaje listo para mostrar al usuario.
 * "irAjustes" = true cuando el permiso está BLOQUEADO: la pantalla muestra "Abrir Ajustes".
 */
export class ErrorPeriferico extends Error {
  constructor(
    mensaje: string,
    public readonly irAjustes = false,
  ) {
    super(mensaje);
    this.name = "ErrorPeriferico";
  }
}
