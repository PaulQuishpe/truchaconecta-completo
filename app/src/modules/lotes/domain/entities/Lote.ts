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
}

/** Lo que se guarda al crear o editar: el id y la disponibilidad los calcula el sistema. */
export type NuevoLote = Omit<Lote, "id" | "disponible">;
