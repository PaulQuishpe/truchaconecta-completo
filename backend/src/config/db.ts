import { Pool, types } from "pg";

import type { Consulta, Transaccion } from "../repositories/consulta";
import { env } from "./env";

types.setTypeParser(1082, (v) => v); // DATE -> "AAAA-MM-DD" (sin desfases de zona horaria)
types.setTypeParser(1700, (v) => parseFloat(v)); // NUMERIC -> número

const pool = new Pool({
  connectionString: env.databaseUrl,
  ssl: env.dbSsl ? { rejectUnauthorized: false } : undefined,
  max: 5,
});

/** Consulta suelta, fuera de una transacción. */
export const bd: Consulta = {
  query: (sql, valores) => pool.query(sql, valores as any[]),
};

export const transaccion: Transaccion = async (trabajo) => {
  const cliente = await pool.connect();
  try {
    await cliente.query("BEGIN");
    const resultado = await trabajo({ query: (sql, valores) => cliente.query(sql, valores as any[]) });
    await cliente.query("COMMIT");
    return resultado;
  } catch (error) {
    await cliente.query("ROLLBACK");
    throw error;
  } finally {
    cliente.release();
  }
};

export const cerrarBd = () => pool.end();
