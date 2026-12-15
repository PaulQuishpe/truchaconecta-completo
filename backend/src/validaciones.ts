import { ErrorHttp } from "./errors";

export function exigir(condicion: unknown, mensaje: string, estado = 400): asserts condicion {
  if (!condicion) throw new ErrorHttp(estado, mensaje);
}

export const texto = (valor: unknown): string => (typeof valor === "string" ? valor.trim() : "");

export const esEmail = (valor: unknown): boolean => typeof valor === "string" && /^\S+@\S+\.\S+$/.test(valor.trim());

export function esFechaISO(valor: unknown): valor is string {
  if (typeof valor !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(valor)) return false;
  const [a, m, d] = valor.split("-").map(Number);
  const f = new Date(Date.UTC(a, m - 1, d));
  return f.getUTCFullYear() === a && f.getUTCMonth() === m - 1 && f.getUTCDate() === d;
}

/** Acepta 5000 o "5000". */
export function aNumero(valor: unknown): number {
  return typeof valor === "string" && valor.trim() !== "" ? Number(valor.trim().replace(",", ".")) : (valor as number);
}

export const redondear = (n: number): number => Math.round(n * 100) / 100;

// ---------------------------------------------------------------------------
// Semana 6 · reglas de contraseña (equivalentes a los validadores de Django de la guía)
// ---------------------------------------------------------------------------

/** Contraseñas demasiado comunes: son las primeras que prueba un atacante. */
const CONTRASENAS_COMUNES = new Set([
  "12345678", "123456789", "1234567890", "password", "password1", "contraseña", "contrasena",
  "qwerty123", "qwertyuiop", "11111111", "00000000", "abc12345", "iloveyou", "admin123",
  "trucha123", "ecuador1", "ecuador123", "87654321", "123123123", "abcdefgh",
]);

/**
 * Devuelve la lista de problemas de la contraseña (vacía si es válida):
 * mínimo 8 caracteres, no solo números, no común y que no contenga el usuario del correo.
 */
export function problemasContrasena(password: string, datos: { email?: string; nombre?: string } = {}): string[] {
  const problemas: string[] = [];
  if (password.length < 8) problemas.push("La contraseña debe tener al menos 8 caracteres.");
  if (/^\d+$/.test(password)) problemas.push("La contraseña no puede tener solo números.");
  if (CONTRASENAS_COMUNES.has(password.toLowerCase())) problemas.push("Esa contraseña es demasiado común.");
  const usuario = (datos.email ?? "").split("@")[0].toLowerCase();
  if (usuario.length >= 4 && password.toLowerCase().includes(usuario)) {
    problemas.push("La contraseña se parece demasiado a tu correo.");
  }
  return problemas;
}

// ---------------------------------------------------------------------------
// Semana 7 · tipo REAL de una imagen (no se confía en el nombre ni en lo que diga el celular)
// ---------------------------------------------------------------------------

/** Lee los primeros bytes ("número mágico") del archivo: JPG empieza con FF D8 FF y PNG con 89 50 4E 47. */
export function detectarTipoImagen(contenido: Buffer): "jpg" | "png" | null {
  if (contenido.length >= 3 && contenido[0] === 0xff && contenido[1] === 0xd8 && contenido[2] === 0xff) return "jpg";
  const firmaPng = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  if (contenido.length >= 8 && firmaPng.every((b, i) => contenido[i] === b)) return "png";
  return null;
}

/** Valida una coordenada opcional: ambas o ninguna, y dentro de los rangos del planeta. */
export function leerCoordenadas(b: Record<string, unknown>): { latitud: number | null; longitud: number | null } {
  const vacio = (v: unknown) => v === undefined || v === null || v === "";
  if (vacio(b.latitud) && vacio(b.longitud)) return { latitud: null, longitud: null };
  const latitud = aNumero(b.latitud);
  const longitud = aNumero(b.longitud);
  exigir(typeof latitud === "number" && latitud >= -90 && latitud <= 90, "La latitud debe estar entre -90 y 90.");
  exigir(typeof longitud === "number" && longitud >= -180 && longitud <= 180, "La longitud debe estar entre -180 y 180.");
  return { latitud, longitud };
}
