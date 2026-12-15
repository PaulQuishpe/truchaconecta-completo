import type { NextFunction, Request, Response } from "express";

import { ErrorHttp } from "../errors";

export function manejarErrores(error: any, _req: Request, res: Response, _next: NextFunction) {
  if (error instanceof ErrorHttp) {
    console.warn(`  ${error.estado}: ${error.message}`);
    return res.status(error.estado).json({ error: error.message });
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
  }
  if (error?.type === "entity.too.large") return res.status(413).json({ error: "El archivo es demasiado grande." });

  console.error(error);
  res.status(500).json({ error: "Error interno del servidor." });
}

export const rutaNoEncontrada = (_req: Request, res: Response) => {
  res.status(404).json({ error: "Ruta no encontrada." });
};
