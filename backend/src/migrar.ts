/**
 * npm run migrar · deja la base lista para las semanas 6 y 7.
 *
 * 1. Si el esquema "trucha" no existe, ejecuta sql/esquema_backend.sql (tablas base).
 * 2. Ejecuta sql/02_semana6_7.sql (se puede repetir sin problema).
 * 3. Activa RLS en TODAS las tablas del esquema, incluso las que se agreguen en el futuro
 *    (es lo que en la guía de Django hace la señal post_migrate), y muestra el resultado.
 */
import fs from "fs";
import path from "path";

import { bd, cerrarBd } from "./config/db";

const leer = (archivo: string) => fs.readFileSync(path.join(__dirname, "..", "sql", archivo), "utf8");

async function main() {
  const existe = await bd.query("select to_regclass('trucha.usuarios') as tabla");
  if (!existe.rows[0].tabla) {
    console.log("Creando tablas base (esquema_backend.sql)...");
    await bd.query(leer("esquema_backend.sql"));
  }

  console.log("Aplicando cambios de las semanas 6 y 7 (02_semana6_7.sql)...");
  await bd.query(leer("02_semana6_7.sql"));

  const tablas = await bd.query<{ tablename: string }>("select tablename from pg_tables where schemaname = 'trucha'");
  for (const { tablename } of tablas.rows) {
    // El nombre viene de pg_tables (no del usuario) y se cita con comillas dobles.
    await bd.query(`alter table trucha."${tablename.replace(/"/g, '""')}" enable row level security`);
  }

  const estado = await bd.query<{ tabla: string; rls: boolean }>(
    `select c.relname as tabla, c.relrowsecurity as rls from pg_class c
     where c.relnamespace = 'trucha'::regnamespace and c.relkind = 'r' order by 1`,
  );
  console.table(estado.rows);
  console.log("Listo. Todas las tablas deben mostrar rls = true.");
}

main()
  .catch((e) => {
    console.error("No se pudo migrar:", e.message);
    process.exitCode = 1;
  })
  .finally(() => cerrarBd());
