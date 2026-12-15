import type { Pagina } from "@/shared/dominio/pagina";

import type { FiltrosLotes, Lote } from "../../domain/entities/Lote";
import type { BuscadorLotes } from "../../domain/ports/BuscadorLotes";

export class BuscarLotes {
  constructor(private readonly buscador: BuscadorLotes) {}

  /** Limpia el texto (" plaza " y "plaza" buscan lo mismo) y pide la página. */
  ejecutar(filtros: FiltrosLotes): Promise<Pagina<Lote>> {
    return this.buscador.buscar({
      texto: filtros.texto?.trim() ?? "",
      estado: filtros.estado ?? null,
      pagina: filtros.pagina && filtros.pagina > 0 ? filtros.pagina : 1,
    });
  }
}
