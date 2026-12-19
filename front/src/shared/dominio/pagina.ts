/** Semana 6: respuesta paginada del servidor (misma forma que Django REST Framework). */
export interface Pagina<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}
