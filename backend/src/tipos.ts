// Formas de los datos que viajan por la API (JSON). Son las mismas que usa la app.
export type Rol = "admin" | "negociante";
export type EstadoLote = "planificado" | "en_transito" | "recibido" | "distribuido";
export type MetodoPago = "transferencia" | "deposito" | "efectivo";
export type EstadoReserva = "pendiente" | "confirmada" | "entregada" | "cancelada";

export interface Perfil {
  id: string;
  nombre: string;
  email: string;
  telefono: string;
  negocio: string;
  rol: Rol;
}

export interface NuevoLote {
  codigo: string;
  producto: string;
  origen: string;
  cantidadTotal: number;
  precioUnitario: number;
  fechaImportacion: string;
  fechaLlegadaEstimada: string;
  estado: EstadoLote;
  docSanitaria: string;
}

export interface Lote extends NuevoLote {
  id: string;
  disponible: number;
}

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
  fechaEntregaEstimada: string | null;
  comprobantePath: string | null;
  estado: EstadoReserva;
  loteCodigo: string;
  producto: string;
  usuarioNombre: string;
  negocio: string;
}

export interface Sesion {
  id: string;
  rol: Rol;
}
