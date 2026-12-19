import type { EstadoReserva, MetodoPago } from "../domain/entities/Reserva";

export const ETIQUETA_PAGO: Record<MetodoPago, string> = {
  transferencia: "Transferencia",
  deposito: "Depósito",
  efectivo: "Efectivo",
};

export const ETIQUETA_ESTADO: Record<EstadoReserva, string> = {
  pendiente: "Pendiente",
  confirmada: "Confirmada",
  entregada: "Entregada",
  cancelada: "Cancelada",
};
