/**
 * LÓGICA PURA: ¿la foto se puede enviar?
 * Es una COMODIDAD para el usuario (avisa antes de gastar datos). La SEGURIDAD la pone el
 * servidor, que vuelve a revisar el peso y el tipo real del archivo.
 */
import type { FotoElegida } from "../ports";

export const FOTO_MAX_BYTES = 2 * 1024 * 1024; // 2 MB, igual que el servidor
const TIPOS_PERMITIDOS = ["image/jpeg", "image/jpg", "image/png"];

/** Devuelve el problema en español, o null si la foto sirve. */
export function validarFoto(foto: FotoElegida): string | null {
  if (!TIPOS_PERMITIDOS.includes(foto.tipo.toLowerCase())) return "Solo se aceptan fotos JPG o PNG.";
  if (foto.bytes !== undefined && foto.bytes > FOTO_MAX_BYTES) return "La foto no puede superar 2 MB.";
  return null; // Si el sistema no informa el peso, decide el servidor.
}
