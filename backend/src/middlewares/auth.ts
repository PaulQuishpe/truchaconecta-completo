import type { NextFunction, Request, RequestHandler, Response } from "express";
import jwt from "jsonwebtoken";

import { env } from "../config/env";
import { ErrorHttp } from "../errors";
import type { Sesion } from "../tipos";

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      sesion?: Sesion;
    }
  }
}

export const verificarToken: RequestHandler = (req: Request, _res: Response, next: NextFunction) => {
  const cabecera = req.headers.authorization ?? "";
  const token = cabecera.startsWith("Bearer ") ? cabecera.slice(7) : "";
  try {
    const datos = jwt.verify(token, env.jwtSecret) as jwt.JwtPayload;
    // Un refresh NO sirve como token de acceso (semana 6): solo se acepta en /auth/token/refrescar.
    if (datos.tipo === "refresh") throw new Error("se envió un refresh como acceso");
    if (typeof datos.sub !== "string" || (datos.rol !== "admin" && datos.rol !== "negociante")) {
      throw new Error("token sin datos de sesión");
    }
    req.sesion = { id: datos.sub, rol: datos.rol };
    next();
  } catch {
    next(new ErrorHttp(401, "Inicia sesión para continuar."));
  }
};

export const soloAdmin: RequestHandler = (req, _res, next) => {
  if (req.sesion?.rol !== "admin") return next(new ErrorHttp(403, "Solo el administrador puede hacer esto."));
  next();
};
