import type { FotoParaSubir, Lote } from "../../domain/entities/Lote";
import type { GestorFotoLote } from "../../domain/ports/BuscadorLotes";

const TIPOS = ["image/jpeg", "image/jpg", "image/png"];

export class SubirFotoLote {
  constructor(private readonly gestor: GestorFotoLote) {}

  /** El servidor vuelve a validar; aquí solo se evita enviar algo que seguro será rechazado. */
  async ejecutar(id: string, foto: FotoParaSubir): Promise<Lote> {
    if (!TIPOS.includes(foto.tipo.toLowerCase())) throw new Error("Solo se aceptan fotos JPG o PNG.");
    return this.gestor.subirFoto(id, foto);
  }
}
