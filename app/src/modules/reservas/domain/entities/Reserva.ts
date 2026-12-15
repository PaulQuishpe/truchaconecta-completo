export type MetodoPago = "transferencia" | "deposito" | "efectivo";
export type EstadoReserva = "pendiente" | "confirmada" | "entregada" | "cancelada";

export const METODOS_PAGO: MetodoPago[] = ["transferencia", "deposito", "efectivo"];
export const ESTADOS_RESERVA: EstadoReserva[] = ["pendiente", "confirmada", "entregada", "cancelada"];

/** Una reserva de ovas que hace un negociante sobre un lote. */
export interface Reserva {
  id: string;
  usuarioId: string;
  loteId: string;
  cantidad: number;
  total: number;
  metodoPago: MetodoPago;
  requiereFactura: boolean;
  facturaNombre: string;
  facturaIdentificacion: string;
  facturaEmail: string;
  ubicacionEntrega: string;
  fechaEntregaEstimada: string | null; // AAAA-MM-DD; la define el administrador
  comprobantePath: string | null; // ruta del comprobante en el almacenamiento
  estado: EstadoReserva;
  // Datos del lote y del negociante, para mostrar en las listas
  loteCodigo: string;
  producto: string;
  usuarioNombre: string;
  negocio: string;
}
