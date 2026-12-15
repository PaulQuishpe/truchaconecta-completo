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
