export function mensajeDeError(error: unknown): string {
  return error instanceof Error ? error.message : "Ocurrió un error inesperado.";
}

/** Resume los errores de un formulario en una frase, para mostrarla junto al botón Guardar. */
export function resumenErrores(errores: Record<string, string | undefined>): string {
  const mensajes = Object.values(errores).filter((m): m is string => !!m);
  const cuantos = mensajes.length === 1 ? "1 problema" : `${mensajes.length} problemas`;
  return `Revisa el formulario (${cuantos}): ${mensajes.slice(0, 3).join(" ")}`;
}
