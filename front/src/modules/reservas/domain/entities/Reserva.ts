/** Una RESERVA de alevines que hace un criadero. */
export type EstadoReserva = "pendiente" | "confirmada" | "en_camino" | "entregada" | "cancelada";
export type MetodoPago = "transferencia" | "anticipo" | "contra_entrega" | "tarjeta";
export type FormaEntrega = "domicilio" | "retiro";

export interface Reserva {
  id: string;
  usuarioId: string;
  loteId: string;
  loteCodigo: string;
  producto: string;
  talla: string;
  precioUnitario: number;
  fechaEntregaVenta: string;
  fechaConfirmacion: string;
  puntoRetiro: string;
  cantidad: number;
  total: number;
  montoPagado: number;
  saldo: number;
  metodoPago: MetodoPago | "";
  formaEntrega: FormaEntrega | "";
  ubicacionEntrega: string;
  latitud: number | null;
  longitud: number | null;
  fechaEntregaEstimada: string | null;
  confirmadaEn: string | null;
  entregadaEn: string | null;
  creadoEn: string;
  comprobantePath: string | null;
  estado: EstadoReserva;
  /** 1 = recibe primero. null si está entregada o cancelada. */
  prioridad: number | null;
  usuarioNombre: string;
  negocio: string;
  /** Teléfono del criadero (para el botón «Llamar» del administrador). */
  telefono?: string;
}

/** Lo que el criadero elige al CONFIRMAR (15 días antes). */
export interface DatosConfirmacion {
  fechaEntrega: string;
  formaEntrega: FormaEntrega | "";
  metodoPago: MetodoPago | "";
  ubicacionEntrega: string;
  latitud: number | null;
  longitud: number | null;
}

/** Una fila del orden de entrega (panel del administrador). */
export interface FilaEntrega {
  prioridad: number;
  asignado: number;
  cobertura: "completa" | "parcial" | "sin_stock";
  reserva: Reserva;
}

export interface ImagenComprobante {
  base64: string;
  tipo: string;
}
