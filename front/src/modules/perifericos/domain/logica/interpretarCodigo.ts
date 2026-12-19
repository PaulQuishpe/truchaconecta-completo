/**
 * LÓGICA PURA: ¿qué significa lo que leyó el escáner?
 *
 * TEORÍA — QR vs código de barras:
 *  - QR: cuadrado, guarda mucho texto (un enlace, un id).
 *  - Código de barras (EAN-13, Code 128...): rayas, guarda un número corto.
 * La cámara lee ambos y entrega un TEXTO; aquí se decide qué hacer con él.
 *
 * Reglas:
 *  1. "truchaconecta://lote/<uuid>" -> abrir ese lote.
 *  2. Un UUID suelto -> abrir ese lote.
 *  3. Cualquier otro texto o número -> usarlo como búsqueda en la lista de lotes.
 */
export type CodigoLeido =
  | { tipo: "lote"; id: string }
  | { tipo: "busqueda"; texto: string }
  | { tipo: "vacio" };

// Un UUID tiene 8-4-4-4-12 caracteres hexadecimales (así los genera PostgreSQL).
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
// Se aceptan el esquema corto y el que declara app.json ("truchaconectaintegrador").
const ENLACE_LOTE = /^truchaconecta(?:integrador)?:\/\/lote\/([^/?#\s]+)\/?$/i;

export function interpretarCodigo(contenido: string): CodigoLeido {
  const texto = contenido.trim();
  if (!texto) return { tipo: "vacio" };

  const enlace = ENLACE_LOTE.exec(texto);
  if (enlace && UUID.test(enlace[1])) return { tipo: "lote", id: enlace[1].toLowerCase() };
  if (UUID.test(texto)) return { tipo: "lote", id: texto.toLowerCase() };
  return { tipo: "busqueda", texto };
}

/** Texto que debe contener el QR de un lote (para imprimirlo en la caja o en el letrero). */
export function enlaceDeLote(id: string): string {
  return `truchaconecta://lote/${id}`;
}
