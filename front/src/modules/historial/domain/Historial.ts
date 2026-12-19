/** Historiales: compras de un criadero y ventas del administrador. */
import type { Reserva } from "@/modules/reservas/domain/entities/Reserva";

export interface HistorialCompras {
  anio: number;
  alevines: number;
  gastado: number;
  compras: Reserva[];
}

export interface VentaHistorial {
  id: string;
  codigo: string;
  talla: string;
  estado: "abierta" | "cerrada";
  fechaEntrega: string;
  importacion: string;
  cantidadTotal: number;
  vendidos: number;
  entregados: number;
  entregas: number;
  cobrado: number;
  saldo: number;
  mortalidadPorcentaje: number | null;
}

export interface HistorialVentas {
  desde: string;
  hasta: string;
  vendidos: number;
  entregados: number;
  entregas: number;
  cobrado: number;
  saldo: number;
  ovasImportadas: number;
  mortalidadPorcentaje: number | null;
  ventas: VentaHistorial[];
}

export interface Criadero {
  id: number;
  nombre: string;
  negocio: string;
}

export interface FiltrosHistorial {
  desde?: string;
  hasta?: string;
  criaderoId?: number | null;
}

export interface HistorialRepository {
  compras(anio: number): Promise<HistorialCompras>;
  ventas(filtros: FiltrosHistorial): Promise<HistorialVentas>;
  criaderos(): Promise<Criadero[]>;
}

/** Rango de un año completo: 2026 -> 2026-01-01 a 2026-12-31. */
export function rangoDelAnio(anio: number): { desde: string; hasta: string } {
  return { desde: `${anio}-01-01`, hasta: `${anio}-12-31` };
}

/** Las ventas con saldo pendiente primero; luego por fecha de entrega (más recientes arriba). */
export function ordenarVentas(ventas: VentaHistorial[]): VentaHistorial[] {
  return [...ventas].sort((a, b) => Number(b.saldo > 0) - Number(a.saldo > 0) || b.fechaEntrega.localeCompare(a.fechaEntrega));
}
