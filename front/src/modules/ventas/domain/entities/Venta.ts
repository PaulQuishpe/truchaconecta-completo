/** Una VENTA DE ALEVINES que publica el administrador (sale de una importación). */
export type EstadoVenta = "abierta" | "cerrada";

export interface ImportacionResumen {
  id: string;
  codigo: string;
  pais: string;
  proveedor: string;
  certificado: string;
}

export interface Venta {
  id: string;
  codigo: string;
  producto: string;
  importacion: ImportacionResumen | null;
  talla: string;
  cantidadTotal: number;
  cantidadMinima: number;
  precioUnitario: number;
  fechaEntrega: string; // AAAA-MM-DD, fecha TENTATIVA de entrega
  fechaConfirmacion: string; // 15 días antes: desde aquí se pide confirmar
  puntoRetiro: string;
  estado: EstadoVenta;
  reservado: number;
  disponible: number;
  foto: string | null;
}

/** Lo que se envía al publicar o editar (el servidor genera el código si va vacío). */
export interface NuevaVenta {
  importacionId?: string;
  codigo?: string;
  talla: string;
  cantidadTotal: number;
  cantidadMinima: number;
  precioUnitario: number;
  fechaEntrega: string;
  puntoRetiro: string;
  estado: EstadoVenta;
}

export interface FiltrosVentas {
  texto?: string;
  estado?: EstadoVenta | null;
}

export interface FotoParaSubir {
  uri: string;
  nombre: string;
  tipo: string;
  base64?: string;
}
