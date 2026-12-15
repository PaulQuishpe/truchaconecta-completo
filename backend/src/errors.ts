/**
 * Error con código HTTP: el manejador de errores lo convierte en la respuesta JSON.
 *
 * Semana 6: "campos" (opcional) lleva los mensajes por casilla, por ejemplo
 * { password: "Debe tener al menos 8 caracteres." }, para que la app pinte cada error
 * junto a su campo. La respuesta queda así: { error: "...", campos: { ... } }.
 */
export class ErrorHttp extends Error {
  constructor(
    public readonly estado: number,
    mensaje: string,
    public readonly campos?: Record<string, string>,
  ) {
    super(mensaje);
  }
}

/** 400 con varios errores de validación a la vez (todos los problemas en una sola respuesta). */
export class ErrorValidacion extends ErrorHttp {
  constructor(campos: Record<string, string>) {
    super(400, Object.values(campos).join(" "), campos);
  }
}
