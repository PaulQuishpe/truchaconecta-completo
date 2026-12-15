import { ErrorApi, peticion } from "@/core/api/clienteApi";

import type { Lote, NuevoLote } from "../../domain/entities/Lote";
import type { LoteRepository } from "../../domain/ports/LoteRepository";

// El servidor ya responde con la misma forma que usa la app: no hace falta traducir columnas.
export class LoteRepositoryApi implements LoteRepository {
  obtenerTodos(): Promise<Lote[]> {
    return peticion<Lote[]>("GET", "/lotes");
  }

  async obtenerPorId(id: string): Promise<Lote | null> {
    try {
      return await peticion<Lote>("GET", `/lotes/${id}`);
    } catch (e) {
      if (e instanceof ErrorApi && e.estado === 404) return null;
      throw e;
    }
  }

  crear(lote: NuevoLote): Promise<Lote> {
    return peticion<Lote>("POST", "/lotes", lote);
  }

  actualizar(id: string, lote: NuevoLote): Promise<Lote> {
    return peticion<Lote>("PUT", `/lotes/${id}`, lote);
  }

  async eliminar(id: string): Promise<void> {
    await peticion<void>("DELETE", `/lotes/${id}`);
  }
}
