/** Una IMPORTACIÓN de ovas (solo la ve el administrador; queda como historial). */
export interface Documento {
  id: string;
  nombre: string;
  tipo: string;
  tamano: number;
  creadoEn: string;
}

export interface Importacion {
  id: string;
  codigo: string;
  pais: string;
  proveedor: string;
  fechaLlegada: string;
  cantidadOvas: number;
  alevinesObtenidos: number | null;
  costo: number;
  certificado: string;
  mortalidad: number | null;
  mortalidadPorcentaje: number | null;
  numVentas: number;
  aLaVenta: number;
  sinAsignar: number;
  reservados: number;
  vendido: number;
  cobrado: number;
  documentos: Documento[];
}

export interface VentaDeImportacion {
  id: string;
  codigo: string;
  talla: string;
  cantidadTotal: number;
  reservado: number;
  estado: "abierta" | "cerrada";
  fechaEntrega: string;
}

export interface NuevaImportacion {
  pais: string;
  proveedor: string;
  fechaLlegada: string;
  cantidadOvas: number;
  alevinesObtenidos: number | null;
  costo: number;
  certificado: string;
}
