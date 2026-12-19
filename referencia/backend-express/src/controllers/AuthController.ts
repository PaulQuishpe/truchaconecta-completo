import type { Request, Response } from "express";

import type { AuthService } from "../services/AuthService";

export class AuthController {
  constructor(private readonly servicio: AuthService) {}

  registro = async (req: Request, res: Response) => {
    res.status(201).json(await this.servicio.registrar(req.body ?? {}));
  };

  login = async (req: Request, res: Response) => {
    res.json(await this.servicio.iniciarSesion(req.body ?? {}));
  };

  /** Semana 6: cambia un refresh vigente por un par nuevo { token, refresh }. */
  refrescar = async (req: Request, res: Response) => {
    res.json(await this.servicio.refrescar(req.body ?? {}));
  };

  /** Semana 6: invalida el refresh al cerrar sesión. */
  logout = async (req: Request, res: Response) => {
    await this.servicio.cerrarSesion(req.body ?? {});
    res.status(204).end();
  };

  perfil = async (req: Request, res: Response) => {
    res.json(await this.servicio.perfil(req.sesion!.id));
  };
}
