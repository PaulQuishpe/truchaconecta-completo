// Funciones puras (sin React ni Supabase) que usan las reglas de validación.

/** Acepta solo fechas reales con formato AAAA-MM-DD. */
export function esFechaISO(texto: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(texto)) return false;
  const [a, m, d] = texto.split("-").map(Number);
  const f = new Date(Date.UTC(a, m - 1, d));
  return f.getUTCFullYear() === a && f.getUTCMonth() === m - 1 && f.getUTCDate() === d;
}

export function esEmail(texto: string): boolean {
  return /^\S+@\S+\.\S+$/.test(texto.trim());
}

export function esEnteroPositivo(texto: string): boolean {
  return /^\d+$/.test(texto.trim()) && Number(texto) > 0;
}
