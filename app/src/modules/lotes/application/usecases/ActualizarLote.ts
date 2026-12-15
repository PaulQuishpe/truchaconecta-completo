import type { LoteRepository } from "../../domain/ports/LoteRepository";
import { aNuevoLote, limpiarLote, validarLote, type DatosLote } from "../../domain/rules/validarLote";
import type { ResultadoLote } from "./CrearLote";

export class ActualizarLote {
  constructor(private readonly repositorio: LoteRepository) {}

  async ejecutar(id: string, datos: DatosLote): Promise<ResultadoLote> {
    const limpios = limpiarLote(datos);
    const errores = validarLote(limpios);
    if (Object.keys(errores).length > 0) return { ok: false, errores };
    const lote = await this.repositorio.actualizar(id, aNuevoLote(limpios));
    return { ok: true, lote };
  }
}
