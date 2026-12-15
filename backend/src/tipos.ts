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
  /** Semana 7: ruta relativa de la foto en la carpeta de medios (la API la devuelve como URL completa). */
  foto: string | null;
}

/** Semana 6: filtros de búsqueda de lotes (GET /api/lotes?search=&estado=&page=). */
export interface FiltrosLotes {
  texto?: string | null;
  estado?: EstadoLote | null;
}

/** Semana 6: respuesta paginada, con la misma forma que usa Django REST Framework. */
export interface Pagina<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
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
  /** Semana 7: punto GPS de entrega (opcional; se llena con «Usar mi ubicación»). */
  latitud: number | null;
  longitud: number | null;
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
