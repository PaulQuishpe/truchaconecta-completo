import type { Lote, NuevoLote } from "../entities/Lote";

export interface LoteRepository {
  obtenerTodos(): Promise<Lote[]>;
  obtenerPorId(id: string): Promise<Lote | null>;
  crear(lote: NuevoLote): Promise<Lote>;
  actualizar(id: string, lote: NuevoLote): Promise<Lote>;
  eliminar(id: string): Promise<void>;
}
