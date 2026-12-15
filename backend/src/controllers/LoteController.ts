import type { Request, Response } from "express";

import type { LoteService } from "../services/LoteService";

export class LoteController {
  constructor(private readonly servicio: LoteService) {}

  listar = async (_req: Request, res: Response) => {
    res.json(await this.servicio.listar());
  };

  obtener = async (req: Request, res: Response) => {
    res.json(await this.servicio.obtener(req.params.id));
  };

  crear = async (req: Request, res: Response) => {
    res.status(201).json(await this.servicio.crear(req.body ?? {}));
  };

  actualizar = async (req: Request, res: Response) => {
    res.json(await this.servicio.actualizar(req.params.id, req.body ?? {}));
  };

  eliminar = async (req: Request, res: Response) => {
    await this.servicio.eliminar(req.params.id);
    res.status(204).end();
  };
}
