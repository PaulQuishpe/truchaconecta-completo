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

// Si la base cierra una conexión que estaba inactiva (Supabase la recicla, o la base se reinicia),
// "pg" emite este evento. Sin este oyente, Node detiene TODO el servidor. Con él, se registra
// el aviso y la siguiente consulta abre una conexión nueva (o la API responde 503).
pool.on("error", (error) => {
  console.warn(`  Aviso: la base cerró una conexión inactiva (${(error as { code?: string }).code ?? error.message}).`);
});

/** Consulta suelta, fuera de una transacción. */
export const bd: Consulta = {
  query: (sql, valores) => pool.query(sql, valores as any[]) as Promise<any>,
};

export const transaccion: Transaccion = async (trabajo) => {
  const cliente = await pool.connect();
  try {
    await cliente.query("BEGIN");
    const resultado = await trabajo({ query: (sql, valores) => cliente.query(sql, valores as any[]) as Promise<any> });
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
