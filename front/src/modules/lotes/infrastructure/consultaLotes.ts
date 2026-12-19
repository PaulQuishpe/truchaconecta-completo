import type { FiltrosLotes } from "../domain/entities/Lote";

/** Convierte los filtros en "?search=...&estado=...&page=N" (función pura, se prueba sin red). */
export function armarConsulta(filtros: FiltrosLotes = {}): string {
  const parametros = new URLSearchParams();
  const texto = filtros.texto?.trim();
  if (texto) parametros.set("search", texto);
  if (filtros.estado) parametros.set("estado", filtros.estado);
  parametros.set("page", String(filtros.pagina && filtros.pagina > 0 ? filtros.pagina : 1));
  return `?${parametros.toString()}`;
}
