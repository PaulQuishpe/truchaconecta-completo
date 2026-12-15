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

  perfil = async (req: Request, res: Response) => {
    res.json(await this.servicio.perfil(req.sesion!.id));
  };
}
