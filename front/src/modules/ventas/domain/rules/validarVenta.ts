/** REGLAS de una venta de alevines (TypeScript puro: se prueban sin teléfono ni servidor). */
import { leerEntero, leerMonto } from "@/shared/formatos";
import { esFechaISO } from "@/shared/dominio/validaciones";

import type { EstadoVenta, NuevaVenta, Venta } from "../entities/Venta";

/** Lo que escribe el administrador en el formulario (todo como texto). */
export interface DatosVenta {
  importacionId: string;
  codigo: string;
  talla: string;
  cantidadTotal: string;
  cantidadMinima: string;
  precioUnitario: string;
  fechaEntrega: string;
  puntoRetiro: string;
  estado: EstadoVenta;
}

export type ErroresVenta = Partial<Record<keyof DatosVenta, string>>;

export const VENTA_VACIA: DatosVenta = {
  importacionId: "", codigo: "", talla: "", cantidadTotal: "", cantidadMinima: "1000",
  precioUnitario: "", fechaEntrega: "", puntoRetiro: "", estado: "abierta",
};

export function validarVenta(d: DatosVenta, editando = false): ErroresVenta {
  const e: ErroresVenta = {};
  if (!editando && !d.importacionId) e.importacionId = "Elige de qué importación salen los alevines.";
  if (d.codigo.trim() && d.codigo.trim().length < 3) e.codigo = "El código debe tener al menos 3 caracteres.";
  if (!d.talla.trim()) e.talla = "Escribe la talla o edad (por ejemplo 3-5 cm).";
  const total = leerEntero(d.cantidadTotal);
  if (!(total > 0)) e.cantidadTotal = "Escribe cuántos alevines pones a la venta.";
  const minimo = leerEntero(d.cantidadMinima);
  if (!(minimo > 0)) e.cantidadMinima = "El mínimo por reserva debe ser al menos 1.";
  else if (total > 0 && minimo > total) e.cantidadMinima = "El mínimo no puede ser mayor que la cantidad a la venta.";
  const precio = leerMonto(d.precioUnitario);
  if (!(precio > 0)) e.precioUnitario = "Escribe el precio por alevín (por ejemplo 0,15).";
  if (!esFechaISO(d.fechaEntrega.trim())) e.fechaEntrega = "Elige la fecha de entrega en el calendario.";
  return e;
}

export function aNuevaVenta(d: DatosVenta): NuevaVenta {
  return {
    ...(d.importacionId ? { importacionId: d.importacionId } : {}),
    ...(d.codigo.trim() ? { codigo: d.codigo.trim().toUpperCase() } : {}),
    talla: d.talla.trim(),
    cantidadTotal: leerEntero(d.cantidadTotal),
    cantidadMinima: leerEntero(d.cantidadMinima),
    precioUnitario: leerMonto(d.precioUnitario),
    fechaEntrega: d.fechaEntrega.trim(),
    puntoRetiro: d.puntoRetiro.trim(),
    estado: d.estado,
  };
}

export function datosDeVenta(v: Venta): DatosVenta {
  return {
    importacionId: v.importacion?.id ?? "",
    codigo: v.codigo,
    talla: v.talla,
    cantidadTotal: String(v.cantidadTotal),
    cantidadMinima: String(v.cantidadMinima),
    precioUnitario: String(v.precioUnitario).replace(".", ","),
    fechaEntrega: v.fechaEntrega,
    puntoRetiro: v.puntoRetiro,
    estado: v.estado,
  };
}

/** Porcentaje reservado (para la barra). */
export function porcentajeReservado(v: Pick<Venta, "reservado" | "cantidadTotal">): number {
  return v.cantidadTotal > 0 ? Math.min(100, Math.round((v.reservado * 100) / v.cantidadTotal)) : 0;
}
