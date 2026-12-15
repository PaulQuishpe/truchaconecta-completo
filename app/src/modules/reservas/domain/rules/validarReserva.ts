import { esEmail, esEnteroPositivo, esFechaISO } from "../../../../shared/dominio/validaciones";
import { ESTADOS_RESERVA, METODOS_PAGO, type EstadoReserva, type MetodoPago } from "../entities/Reserva";

/** Lo que escribe el usuario en el formulario. */
export type DatosReserva = {
  loteId: string;
  cantidad: string;
  metodoPago: MetodoPago;
  ubicacionEntrega: string;
  /** Semana 7: coordenadas como texto (las llena el GPS); opcionales. */
  latitud?: string;
  longitud?: string;
  requiereFactura: boolean;
  facturaNombre: string;
  facturaIdentificacion: string;
  facturaEmail: string;
  fechaEntregaEstimada: string; // solo la usa el administrador
  estado: EstadoReserva; // solo lo cambia el administrador
};

export type ErroresReserva = Partial<Record<keyof DatosReserva | "comprobante", string>>;

export type ContextoValidacion = { tieneComprobante: boolean };

export function validarReserva(d: DatosReserva, ctx: ContextoValidacion): ErroresReserva {
  const errores: ErroresReserva = {};

  if (d.loteId.length === 0) errores.loteId = "Falta el lote.";
  if (!esEnteroPositivo(d.cantidad)) errores.cantidad = "La cantidad debe ser un entero mayor que 0.";
  if (!METODOS_PAGO.includes(d.metodoPago)) errores.metodoPago = "Elige un método de pago.";
  if (d.ubicacionEntrega.trim().length < 10) {
    errores.ubicacionEntrega = "Escribe la dirección de entrega con al menos 10 caracteres (ciudad, calle y referencia).";
  }

  // Semana 7: el punto GPS es opcional, pero si se escribe debe estar completo y en rango.
  const lat = (d.latitud ?? "").trim();
  const lon = (d.longitud ?? "").trim();
  if (lat || lon) {
    const nLat = Number(lat);
    const nLon = Number(lon);
    if (!lat || !Number.isFinite(nLat) || nLat < -90 || nLat > 90) errores.latitud = "La latitud debe estar entre -90 y 90.";
    if (!lon || !Number.isFinite(nLon) || nLon < -180 || nLon > 180) errores.longitud = "La longitud debe estar entre -180 y 180.";
  }

  if (d.requiereFactura) {
    if (d.facturaNombre.trim().length < 3) errores.facturaNombre = "Escribe el nombre o razón social.";
    if (!/^\d{10}(\d{3})?$/.test(d.facturaIdentificacion.trim())) {
      errores.facturaIdentificacion = "Escribe una cédula (10 dígitos) o un RUC (13 dígitos).";
    }
    if (!esEmail(d.facturaEmail)) errores.facturaEmail = "Escribe un correo válido para enviar la factura.";
  }

  if (d.fechaEntregaEstimada.trim().length > 0 && !esFechaISO(d.fechaEntregaEstimada.trim())) {
    errores.fechaEntregaEstimada = "Usa el formato AAAA-MM-DD (por ejemplo 2026-12-20).";
  }

  if (!ESTADOS_RESERVA.includes(d.estado)) errores.estado = "Elige un estado válido.";

  const confirma = d.estado === "confirmada" || d.estado === "entregada";
  if (confirma && d.metodoPago !== "efectivo" && !ctx.tieneComprobante) {
    errores.comprobante = "No se puede confirmar una reserva sin el comprobante de pago.";
  }

  return errores;
}

/** Quita espacios sobrantes y vacía los datos de factura si no la necesita. */
export function limpiarReserva(d: DatosReserva): DatosReserva {
  return {
    loteId: d.loteId,
    cantidad: d.cantidad.trim(),
    metodoPago: d.metodoPago,
    ubicacionEntrega: d.ubicacionEntrega.trim(),
    latitud: (d.latitud ?? "").trim().replace(",", "."),
    longitud: (d.longitud ?? "").trim().replace(",", "."),
    requiereFactura: d.requiereFactura,
    facturaNombre: d.requiereFactura ? d.facturaNombre.trim() : "",
    facturaIdentificacion: d.requiereFactura ? d.facturaIdentificacion.trim() : "",
    facturaEmail: d.requiereFactura ? d.facturaEmail.trim().toLowerCase() : "",
    fechaEntregaEstimada: d.fechaEntregaEstimada.trim(),
    estado: d.estado,
  };
}
