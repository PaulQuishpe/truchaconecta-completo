import { esEnteroPositivo, esFechaISO } from "../../../../shared/dominio/validaciones";
import { ESTADOS_LOTE, type EstadoLote, type NuevoLote } from "../entities/Lote";

/** Lo que escribe el usuario en el formulario: todo texto. */
export type DatosLote = {
  codigo: string;
  producto: string;
  origen: string;
  cantidadTotal: string;
  precioUnitario: string;
  fechaImportacion: string;
  fechaLlegadaEstimada: string;
  estado: EstadoLote;
  docSanitaria: string;
};

export type ErroresLote = Partial<Record<keyof DatosLote, string>>;

export function validarLote(d: DatosLote): ErroresLote {
  const errores: ErroresLote = {};

  if (d.codigo.trim().length < 3) errores.codigo = "El código debe tener al menos 3 caracteres.";
  if (d.producto.trim().length === 0) errores.producto = "Escribe el producto.";
  if (d.origen.trim().length === 0) errores.origen = "Escribe el origen del lote.";
  if (!esEnteroPositivo(d.cantidadTotal)) errores.cantidadTotal = "La cantidad debe ser un entero mayor que 0.";
  else if (Number(d.cantidadTotal) > 2_000_000_000) errores.cantidadTotal = "La cantidad no puede superar 2.000.000.000 ovas.";
  if (!/^\d+(\.\d{1,4})?$/.test(d.precioUnitario.trim()) || Number(d.precioUnitario) <= 0) {
    errores.precioUnitario = "El precio debe ser un número mayor que 0 (por ejemplo 0.045).";
  }
  if (!esFechaISO(d.fechaImportacion.trim())) {
    errores.fechaImportacion = "Usa el formato AAAA-MM-DD (por ejemplo 2026-12-01).";
  }
  if (!esFechaISO(d.fechaLlegadaEstimada.trim())) {
    errores.fechaLlegadaEstimada = "Usa el formato AAAA-MM-DD (por ejemplo 2026-12-15).";
  } else if (
    esFechaISO(d.fechaImportacion.trim()) &&
    d.fechaLlegadaEstimada.trim() < d.fechaImportacion.trim()
  ) {
    errores.fechaLlegadaEstimada = "La llegada estimada no puede ser antes de la importación.";
  }
  if (!ESTADOS_LOTE.includes(d.estado)) errores.estado = "Elige un estado válido.";

  return errores;
}

/** Quita espacios sobrantes y cambia la coma decimal por punto. */
export function limpiarLote(d: DatosLote): DatosLote {
  return {
    codigo: d.codigo.trim().toUpperCase(),
    producto: d.producto.trim(),
    origen: d.origen.trim(),
    cantidadTotal: d.cantidadTotal.trim(),
    precioUnitario: d.precioUnitario.trim().replace(",", "."),
    fechaImportacion: d.fechaImportacion.trim(),
    fechaLlegadaEstimada: d.fechaLlegadaEstimada.trim(),
    estado: d.estado,
    docSanitaria: d.docSanitaria.trim(),
  };
}

/** Convierte los datos ya validados (texto) en un lote con números. */
export function aNuevoLote(d: DatosLote): NuevoLote {
  return {
    codigo: d.codigo,
    producto: d.producto,
    origen: d.origen,
    cantidadTotal: Number(d.cantidadTotal),
    precioUnitario: Number(d.precioUnitario),
    fechaImportacion: d.fechaImportacion,
    fechaLlegadaEstimada: d.fechaLlegadaEstimada,
    estado: d.estado,
    docSanitaria: d.docSanitaria,
  };
}
