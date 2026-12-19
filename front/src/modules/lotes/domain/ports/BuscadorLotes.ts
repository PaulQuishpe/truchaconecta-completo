import type { Pagina } from "@/shared/dominio/pagina";

import type { FiltrosLotes, Lote, FotoParaSubir } from "../entities/Lote";

/**
 * Semana 6 y 7 · contratos PEQUEÑOS y separados (principio I de SOLID).
 * Se agregaron aparte de LoteRepository para no obligar a quien solo hace el CRUD
 * (por ejemplo, el repositorio en memoria de las pruebas) a implementar búsqueda y fotos.
 */
export interface BuscadorLotes {
  /** Una página de lotes filtrados (20 por página). */
  buscar(filtros: FiltrosLotes): Promise<Pagina<Lote>>;
}

export interface GestorFotoLote {
  /** Sube la foto (multipart) y devuelve el lote con la URL de su foto. */
  subirFoto(id: string, foto: FotoParaSubir): Promise<Lote>;
}
