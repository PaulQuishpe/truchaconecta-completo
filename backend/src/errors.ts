/** Error con código HTTP: el manejador de errores lo convierte en la respuesta JSON. */
export class ErrorHttp extends Error {
  constructor(
    public readonly estado: number,
    mensaje: string,
  ) {
    super(mensaje);
  }
}
