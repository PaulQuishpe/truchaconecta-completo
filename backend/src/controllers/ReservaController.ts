import type { Request, Response } from "express";

import type { ComprobanteService } from "../services/ComprobanteService";
import type { ReservaService } from "../services/ReservaService";
import { ErrorHttp } from "../errors";

export class ReservaController {
  constructor(
    private readonly servicio: ReservaService,
    private readonly comprobantes: ComprobanteService,
  ) {}

  listar = async (req: Request, res: Response) => {
    res.json(await this.servicio.listar(req.sesion!));
  };

  obtener = async (req: Request, res: Response) => {
    res.json(await this.servicio.obtener(req.sesion!, req.params.id));
  };

  crear = async (req: Request, res: Response) => {
    res.status(201).json(await this.servicio.crear(req.sesion!, req.body ?? {}));
  };

  actualizar = async (req: Request, res: Response) => {
    res.json(await this.servicio.actualizar(req.sesion!, req.params.id, req.body ?? {}));
  };

  eliminar = async (req: Request, res: Response) => {
    await this.servicio.eliminar(req.sesion!, req.params.id);
    res.status(204).end();
  };

  subirComprobante = async (req: Request, res: Response) => {
    const ruta = await this.servicio.subirComprobante(req.sesion!, req.body ?? {});
    res.status(201).json({ ruta });
  };

  vincularComprobante = async (req: Request, res: Response) => {
    res.json(await this.servicio.vincularComprobante(req.sesion!, req.params.id, req.body?.ruta));
  };

  urlComprobante = async (req: Request, res: Response) => {
    const ruta = typeof req.query.ruta === "string" ? req.query.ruta : "";
    if (!ruta) throw new ErrorHttp(400, "Falta la ruta del comprobante.");
    const url = this.comprobantes.urlFirmada(req.sesion!, ruta, `${req.protocol}://${req.get("host")}`);
    res.json({ url });
  };

  archivoComprobante = async (req: Request, res: Response) => {
    const { ruta, tipo } = await this.comprobantes.archivo(req.params.token);
    res.type(tipo).sendFile(ruta);
  };
}
