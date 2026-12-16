export type EstadoLote = "planificado" | "en_transito" | "recibido" | "distribuido";

export const ESTADOS_LOTE: EstadoLote[] = ["planificado", "en_transito", "recibido", "distribuido"];

/** Un lote de ovas de trucha importado desde España. */
export interface Lote {
  id: string;
  codigo: string;
  producto: string;
  origen: string;
  cantidadTotal: number;
  precioUnitario: number;
  fechaImportacion: string; // AAAA-MM-DD
  fechaLlegadaEstimada: string; // AAAA-MM-DD
  estado: EstadoLote;
  docSanitaria: string;
  disponible: number; // lo que queda sin reservar
  /** Semana 7: URL de la foto del lote (o null si no tiene). */
  foto?: string | null;
}

/** Lo que se guarda al crear o editar: el id, la disponibilidad y la foto los maneja el sistema. */
export type NuevoLote = Omit<Lote, "id" | "disponible" | "foto">;

/** Semana 6: filtros de la lista (texto en código o producto, y estado). */
export interface FiltrosLotes {
  texto?: string;
  estado?: EstadoLote | null;
  pagina?: number;
}

/** Semana 7: foto elegida en el teléfono, lista para enviarse por multipart/form-data. */
export interface FotoParaSubir {
  uri: string;
  nombre: string;
  tipo: string;
  /** Contenido en base64: se envía como JSON (funciona en todos los Android). */
  base64?: string;
}
