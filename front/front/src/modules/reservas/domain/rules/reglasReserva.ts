/** REGLAS de las reservas (TypeScript puro). El servidor las vuelve a revisar: nunca se confía solo en la app. */
import { diasHasta, leerEntero } from "@/shared/formatos";
import { esFechaISO } from "@/shared/dominio/validaciones";

import type { DatosConfirmacion, EstadoReserva, MetodoPago, Reserva } from "../entities/Reserva";

export const PAGOS: { valor: MetodoPago; titulo: string; detalle: string; pideComprobante: boolean }[] = [
  { valor: "transferencia", titulo: "Transferencia", detalle: "Subes el comprobante", pideComprobante: true },
  { valor: "anticipo", titulo: "Anticipo y saldo", detalle: "Saldo a la entrega", pideComprobante: true },
  { valor: "contra_entrega", titulo: "Contra entrega", detalle: "Pagas al recibir", pideComprobante: false },
  { valor: "tarjeta", titulo: "Tarjeta", detalle: "El importador la cobra", pideComprobante: false },
];

export const TEXTO_ESTADO: Record<EstadoReserva, string> = {
  pendiente: "Reservada",
  confirmada: "Confirmada",
  en_camino: "En camino",
  entregada: "Entregada",
  cancelada: "Cancelada",
};

/** Pasos de la línea de avance (sin "cancelada"). */
export const PASOS: EstadoReserva[] = ["pendiente", "confirmada", "en_camino", "entregada"];

export function pideComprobante(metodo: MetodoPago | ""): boolean {
  return PAGOS.some((p) => p.valor === metodo && p.pideComprobante);
}

/** Cantidad a reservar: entero, >= mínimo y <= disponible. Devuelve el mensaje de error o null. */
export function validarCantidad(texto: string, minimo: number, disponible: number): string | null {
  const n = leerEntero(texto);
  if (!(n > 0)) return "Escribe cuántos alevines quieres.";
  if (n < minimo) return `El mínimo por reserva es ${minimo.toLocaleString("es-EC")} alevines.`;
  if (n > disponible) return `Solo quedan ${disponible.toLocaleString("es-EC")} disponibles.`;
  return null;
}

export type ErroresConfirmacion = Partial<Record<keyof DatosConfirmacion | "comprobante", string>>;

export function validarConfirmacion(d: DatosConfirmacion, tieneComprobante: boolean, hoy: Date = new Date()): ErroresConfirmacion {
  const e: ErroresConfirmacion = {};
  if (!esFechaISO(d.fechaEntrega.trim())) e.fechaEntrega = "Elige la fecha de entrega en el calendario.";
  else if (diasHasta(d.fechaEntrega, hoy) < 0) e.fechaEntrega = "La fecha no puede estar en el pasado.";
  if (!d.formaEntrega) e.formaEntrega = "Elige cómo recibes los alevines.";
  if (d.formaEntrega === "domicilio" && d.ubicacionEntrega.trim().length < 10) {
    e.ubicacionEntrega = "Escribe la dirección de tu criadero (al menos 10 caracteres) o usa el GPS.";
  }
  if (!d.metodoPago) e.metodoPago = "Elige cómo vas a pagar.";
  else if (pideComprobante(d.metodoPago) && !tieneComprobante) e.comprobante = "Adjunta el comprobante del pago.";
  return e;
}

/** El criadero puede CAMBIAR LA CANTIDAD solo mientras no confirme. */
export function puedeModificar(r: Pick<Reserva, "estado">): boolean {
  return r.estado === "pendiente";
}

/** CANCELAR le corresponde al criadero: mientras esté reservada o confirmada (no en camino ni entregada). */
export function puedeCancelar(r: Pick<Reserva, "estado">): boolean {
  return r.estado === "pendiente" || r.estado === "confirmada";
}

/** ¿Hay que pedirle confirmar? (pendiente y ya llegó la fecha de confirmación). */
export function debeConfirmar(r: Pick<Reserva, "estado" | "fechaConfirmacion">, hoy: Date = new Date()): boolean {
  return r.estado === "pendiente" && diasHasta(r.fechaConfirmacion, hoy) <= 0;
}

/** Monto que se puede registrar como pago: > 0 y <= saldo. */
export function validarPago(monto: number, saldo: number): string | null {
  if (!(monto > 0)) return "Escribe un monto mayor que 0.";
  if (monto > saldo + 1e-9) return "El monto no puede superar el saldo.";
  return null;
}

/**
 * Botones rápidos de cantidad (5.000 · 10.000 · 20.000 · 50.000 · Todo): solo los que cumplen
 * el mínimo y caben en lo disponible. Como máximo 4 botones.
 */
export function cantidadesRapidas(minimo: number, disponible: number): number[] {
  if (disponible < minimo) return [];
  const opciones = [5000, 10000, 20000, 50000].filter((n) => n >= minimo && n < disponible);
  const lista = opciones.slice(0, 3);
  lista.push(disponible);
  return lista;
}
