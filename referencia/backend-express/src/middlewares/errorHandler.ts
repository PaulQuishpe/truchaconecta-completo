import type { NextFunction, Request, Response } from "express";
import multer from "multer";

import { ErrorHttp } from "../errors";

/**
 * Semana 6 · 503: la base de datos no responde (Supabase caído, sin internet, clave mal puesta).
 * Se reconoce por el código del error de red o por la clase "08" (conexión) de PostgreSQL.
 */
const CODIGOS_SIN_CONEXION = new Set(["ECONNREFUSED", "ENOTFOUND", "ETIMEDOUT", "EAI_AGAIN", "ECONNRESET", "57P01", "57P03"]);

export function esErrorDeConexion(error: any): boolean {
  const codigo = String(error?.code ?? "");
  return (
    CODIGOS_SIN_CONEXION.has(codigo) ||
    codigo.startsWith("08") ||
    /Connection terminated|timeout exceeded when trying to connect/i.test(String(error?.message ?? ""))
  );
}

export function manejarErrores(error: any, _req: Request, res: Response, _next: NextFunction) {
  if (error instanceof ErrorHttp) {
    console.warn(`  ${error.estado}: ${error.message}`);
    return res.status(error.estado).json(error.campos ? { error: error.message, campos: error.campos } : { error: error.message });
  }

  // Semana 7: errores al recibir la foto (multipart/form-data).
  if (error instanceof multer.MulterError) {
    const mensaje =
      error.code === "LIMIT_FILE_SIZE" ? "La foto no puede superar 2 MB." : "Envía la imagen en el campo «foto».";
    return res.status(400).json({ error: mensaje, campos: { foto: mensaje } });
  }

  // Errores de PostgreSQL traducidos a mensajes entendibles
  switch (error?.code) {
    case "23505":
      return res.status(409).json({ error: "Ya existe un registro con esos datos (por ejemplo, el código del lote)." });
    case "23503":
      return res.status(409).json({ error: "No se puede completar: hay registros relacionados (por ejemplo, reservas del lote)." });
    case "23514":
      return res.status(400).json({ error: "Revisa los datos: alguna regla de la base de datos no se cumple." });
    case "22P02":
      return res.status(400).json({ error: "Identificador inválido." });
    // Tabla o columna inexistente: casi siempre falta ejecutar la migración de las semanas 6-7.
    case "42P01":
    case "42703":
      console.error(`  500: ${error.message} -> ejecuta "npm run migrar" en la carpeta backend`);
      return res.status(500).json({ error: "La base de datos no está actualizada. Ejecuta «npm run migrar» en el backend." });
  }
  if (esErrorDeConexion(error)) {
    console.error(`  503: la base de datos no responde (${error?.code ?? error?.message})`);
    return res.status(503).json({ error: "No fue posible acceder a la base de datos. Inténtalo en unos segundos." });
  }
  if (error?.type === "entity.too.large") return res.status(413).json({ error: "El archivo es demasiado grande." });
  if (error?.type === "entity.parse.failed") return res.status(400).json({ error: "El cuerpo de la petición no es JSON válido." });

  console.error(error);
  res.status(500).json({ error: "Error interno del servidor." });
}

export const rutaNoEncontrada = (_req: Request, res: Response) => {
  res.status(404).json({ error: "Ruta no encontrada." });
};
