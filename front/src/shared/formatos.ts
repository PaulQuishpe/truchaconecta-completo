/** Escribes 20261201 y el campo muestra 2026-12-01. */
export function formatearFecha(texto: string): string {
  const d = texto.replace(/\D/g, "").slice(0, 8);
  if (d.length <= 4) return d;
  if (d.length <= 6) return `${d.slice(0, 4)}-${d.slice(4)}`;
  return `${d.slice(0, 4)}-${d.slice(4, 6)}-${d.slice(6)}`;
}

/** 50000 -> "50.000" (separador de miles de Ecuador). */
export function miles(n: number): string {
  return Math.round(n)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

/** 1500 -> "$1.500,00" */
export function dinero(n: number): string {
  const [entero, decimales] = Math.abs(n).toFixed(2).split(".");
  return `${n < 0 ? "-" : ""}$${miles(Number(entero))},${decimales}`;
}

/** 0.15 -> "$0,15"; 0.045 -> "$0,045" (precio por alevín, sin ceros de más). */
export function precio(n: number): string {
  const texto = n.toFixed(4).replace(/0+$/, "").replace(/\.$/, ".00");
  const [entero, dec] = texto.split(".");
  return `$${entero},${dec.length < 2 ? dec.padEnd(2, "0") : dec}`;
}

const MESES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];

/** "2027-02-01" -> "1 feb 2027" (sin problemas de zona horaria: se lee el texto). */
export function fechaCorta(iso: string | null | undefined): string {
  if (!iso) return "—";
  const [a, m, d] = iso.slice(0, 10).split("-").map(Number);
  if (!a || !m || !d) return iso;
  return `${d} ${MESES[m - 1]} ${a}`;
}

/** Días que faltan desde "hoy" hasta la fecha (negativo si ya pasó). */
export function diasHasta(iso: string, hoy: Date = new Date()): number {
  const [a, m, d] = iso.slice(0, 10).split("-").map(Number);
  const objetivo = Date.UTC(a, m - 1, d);
  const base = Date.UTC(hoy.getFullYear(), hoy.getMonth(), hoy.getDate());
  return Math.round((objetivo - base) / 86400000);
}

/** Convierte lo que escribe la persona ("1.500", "1500") en número entero, o NaN. */
export function leerEntero(texto: string): number {
  const limpio = texto.replace(/[.\s]/g, "");
  return /^\d+$/.test(limpio) ? Number(limpio) : NaN;
}

/** "6.750,50" o "6750.50" -> 6750.5 ; NaN si no es un monto válido. */
export function leerMonto(texto: string): number {
  const t = texto.trim().replace(/\s/g, "");
  if (!t) return NaN;
  const normal = t.includes(",") ? t.replace(/\./g, "").replace(",", ".") : t;
  return /^\d+(\.\d{1,4})?$/.test(normal) ? Number(normal) : NaN;
}
