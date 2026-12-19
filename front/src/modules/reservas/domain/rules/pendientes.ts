/**
 * PENDIENTES DEL ADMINISTRADOR (pantalla de inicio): qué hay que hacer HOY.
 * TypeScript puro: se prueba sin servidor.
 */
import { diasHasta } from "@/shared/formatos";

import type { Reserva } from "../entities/Reserva";

export interface Pendientes {
  /** Criaderos que reservaron pero aún no confirman fecha, lugar y pago. */
  sinConfirmar: Reserva[];
  /** Reservas confirmadas o entregadas con saldo por cobrar. */
  porCobrar: Reserva[];
  /** Entregas de los próximos 7 días (o atrasadas) que aún no se marcan «Entregada». */
  entregas: Reserva[];
  totalPorCobrar: number;
}

export const fechaDeEntrega = (r: Pick<Reserva, "fechaEntregaEstimada" | "fechaEntregaVenta">) =>
  r.fechaEntregaEstimada ?? r.fechaEntregaVenta;

export function calcularPendientes(reservas: Reserva[], hoy: Date = new Date()): Pendientes {
  const sinConfirmar = reservas
    .filter((r) => r.estado === "pendiente")
    .sort((a, b) => a.fechaConfirmacion.localeCompare(b.fechaConfirmacion));
  const porCobrar = reservas
    .filter((r) => (r.estado === "confirmada" || r.estado === "en_camino" || r.estado === "entregada") && r.saldo > 0)
    .sort((a, b) => b.saldo - a.saldo);
  const entregas = reservas
    .filter((r) => (r.estado === "confirmada" || r.estado === "en_camino") && diasHasta(fechaDeEntrega(r), hoy) <= 7)
    .sort((a, b) => fechaDeEntrega(a).localeCompare(fechaDeEntrega(b)));
  const totalPorCobrar = Math.round(porCobrar.reduce((s, r) => s + r.saldo, 0) * 100) / 100;
  return { sinConfirmar, porCobrar, entregas, totalPorCobrar };
}
