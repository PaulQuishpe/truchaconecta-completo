import type { Lote } from "../../domain/entities/Lote";
import type { LoteRepository } from "../../domain/ports/LoteRepository";

export class ObtenerLotes {
  constructor(private readonly repositorio: LoteRepository) {}

  /** Los que llegan primero aparecen primero. */
  async ejecutar(): Promise<Lote[]> {
    const lotes = await this.repositorio.obtenerTodos();
    return [...lotes].sort(
      (a, b) =>
        a.fechaLlegadaEstimada.localeCompare(b.fechaLlegadaEstimada) || a.codigo.localeCompare(b.codigo, "es"),
    );
  }
}
