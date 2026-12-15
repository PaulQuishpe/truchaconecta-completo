// Tipos mínimos para hablar con la base: los repositorios no dependen de "pg" directamente.
export interface Consulta {
  query<T = any>(sql: string, valores?: unknown[]): Promise<{ rows: T[]; rowCount: number | null }>;
}

/** Ejecuta varias consultas como una sola unidad: o todas se guardan o ninguna. */
export type Transaccion = <T>(trabajo: (c: Consulta) => Promise<T>) => Promise<T>;
