import { leerEntero, leerMonto } from "@/shared/formatos";
import { esFechaISO } from "@/shared/dominio/validaciones";

import type { Importacion, NuevaImportacion } from "../entities/Importacion";

export interface DatosImportacion {
  pais: string;
  proveedor: string;
  fechaLlegada: string;
  cantidadOvas: string;
  alevinesObtenidos: string; // vacío = todavía no eclosionan
  costo: string;
  certificado: string;
}

export type ErroresImportacion = Partial<Record<keyof DatosImportacion, string>>;

export const IMPORTACION_VACIA: DatosImportacion = {
  pais: "", proveedor: "", fechaLlegada: "", cantidadOvas: "", alevinesObtenidos: "", costo: "", certificado: "",
};

export function validarImportacion(d: DatosImportacion): ErroresImportacion {
  const e: ErroresImportacion = {};
  if (!d.pais.trim()) e.pais = "Escribe el país de origen.";
  if (!d.proveedor.trim()) e.proveedor = "Escribe el proveedor.";
  if (!esFechaISO(d.fechaLlegada.trim())) e.fechaLlegada = "Elige la fecha de llegada en el calendario.";
  const ovas = leerEntero(d.cantidadOvas);
  if (!(ovas > 0)) e.cantidadOvas = "Escribe la cantidad de ovas.";
  if (d.alevinesObtenidos.trim()) {
    const obtenidos = leerEntero(d.alevinesObtenidos);
    if (Number.isNaN(obtenidos)) e.alevinesObtenidos = "Escribe un número entero.";
    else if (ovas > 0 && obtenidos > ovas) e.alevinesObtenidos = "No pueden ser más que las ovas importadas.";
  }
  if (!(leerMonto(d.costo) >= 0)) e.costo = "Escribe el costo en dólares (por ejemplo 6750,00).";
  return e;
}

export function aNuevaImportacion(d: DatosImportacion): NuevaImportacion {
  return {
    pais: d.pais.trim(),
    proveedor: d.proveedor.trim(),
    fechaLlegada: d.fechaLlegada.trim(),
    cantidadOvas: leerEntero(d.cantidadOvas),
    alevinesObtenidos: d.alevinesObtenidos.trim() ? leerEntero(d.alevinesObtenidos) : null,
    costo: leerMonto(d.costo),
    certificado: d.certificado.trim(),
  };
}

export function datosDeImportacion(i: Importacion): DatosImportacion {
  return {
    pais: i.pais, proveedor: i.proveedor, fechaLlegada: i.fechaLlegada, cantidadOvas: String(i.cantidadOvas),
    alevinesObtenidos: i.alevinesObtenidos === null ? "" : String(i.alevinesObtenidos),
    costo: String(i.costo).replace(".", ","), certificado: i.certificado,
  };
}

/** Mortalidad estimada con lo que se escribe en el formulario (para mostrarla mientras se escribe). */
export function mortalidadEstimada(ovasTexto: string, obtenidosTexto: string): number | null {
  const ovas = leerEntero(ovasTexto);
  const obt = leerEntero(obtenidosTexto);
  if (!(ovas > 0) || Number.isNaN(obt) || obt > ovas) return null;
  return Math.round(((ovas - obt) * 1000) / ovas) / 10;
}
