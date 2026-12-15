import type { Lote } from "../../domain/entities/Lote";
import type { LoteRepository } from "../../domain/ports/LoteRepository";
import { aNuevoLote, limpiarLote, validarLote, type DatosLote, type ErroresLote } from "../../domain/rules/validarLote";

export type ResultadoLote = { ok: true; lote: Lote } | { ok: false; errores: ErroresLote };

export class CrearLote {
  constructor(private readonly repositorio: LoteRepository) {}

  async ejecutar(datos: DatosLote): Promise<ResultadoLote> {
    const limpios = limpiarLote(datos);
    const errores = validarLote(limpios);
    if (Object.keys(errores).length > 0) return { ok: false, errores };
    const lote = await this.repositorio.crear(aNuevoLote(limpios));
    return { ok: true, lote };
  }
}
