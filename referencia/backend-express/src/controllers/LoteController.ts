import type { Request, Response } from "express";

import { leerFiltros, TAMANO_PAGINA, type LoteService } from "../services/LoteService";
import type { Lote, Pagina } from "../tipos";

/** Dirección del servidor tal como la usó el celular (http://IP:3000). */
const baseUrl = (req: Request) => `${req.protocol}://${req.get("host")}`;

/** La base guarda la ruta relativa de la foto; la app necesita la URL completa. */
function conUrlFoto(lote: Lote, req: Request): Lote {
  return { ...lote, foto: lote.foto ? `${baseUrl(req)}/media/${lote.foto}` : null };
}

/** Arma la dirección de otra página conservando los filtros (?search=...&estado=...&page=N). */
function urlPagina(req: Request, pagina: number): string {
  const parametros = new URLSearchParams();
  for (const [clave, valor] of Object.entries(req.query)) {
    if (clave !== "page" && typeof valor === "string") parametros.set(clave, valor);
  }
  parametros.set("page", String(pagina));
  return `${baseUrl(req)}${req.baseUrl}${req.path}?${parametros.toString()}`;
}

export class LoteController {
  constructor(private readonly servicio: LoteService) {}

  /**
   * GET /api/lotes
   *  - Sin ?page: devuelve el arreglo completo (como en la entrega anterior), filtrado si llega
   *    ?search= o ?estado=.
   *  - Con ?page=N (semana 6): devuelve { count, next, previous, results } de 20 en 20.
   */
  listar = async (req: Request, res: Response) => {
    const filtros = leerFiltros(req.query);
    if (req.query.page === undefined) {
      const lotes = filtros.texto || filtros.estado ? await this.servicio.filtrar(filtros) : await this.servicio.listar();
      return res.json(lotes.map((l) => conUrlFoto(l, req)));
    }

    const { total, lotes, pagina } = await this.servicio.buscar(filtros, Number(req.query.page));
    const respuesta: Pagina<Lote> = {
      count: total,
      next: pagina * TAMANO_PAGINA < total ? urlPagina(req, pagina + 1) : null,
      previous: pagina > 1 ? urlPagina(req, pagina - 1) : null,
      results: lotes.map((l) => conUrlFoto(l, req)),
    };
    res.json(respuesta);
  };

  obtener = async (req: Request, res: Response) => {
    res.json(conUrlFoto(await this.servicio.obtener(req.params.id), req));
  };

  crear = async (req: Request, res: Response) => {
    res.status(201).json(conUrlFoto(await this.servicio.crear(req.body ?? {}), req));
  };

  actualizar = async (req: Request, res: Response) => {
    res.json(conUrlFoto(await this.servicio.actualizar(req.params.id, req.body ?? {}), req));
  };

  eliminar = async (req: Request, res: Response) => {
    await this.servicio.eliminar(req.params.id);
    res.status(204).end();
  };

  /**
   * Semana 7 · POST /api/lotes/:id/foto
   * Acepta la foto de dos formas: multipart/form-data (campo "foto") o JSON { base64 }.
   * La segunda es la que usa la app, porque en algunos Android el envío multipart falla
   * sin dar error (igual que el comprobante de pago, que ya viajaba en base64).
   */
  subirFoto = async (req: Request, res: Response) => {
    let archivo: { buffer: Buffer; size: number } | undefined = req.file;
    const base64 = typeof req.body?.base64 === "string" ? req.body.base64.replace(/^data:[^,]+,/, "") : "";
    if (!archivo && base64) {
      const buffer = Buffer.from(base64, "base64");
      archivo = { buffer, size: buffer.length };
    }
    res.json(conUrlFoto(await this.servicio.subirFoto(req.params.id, archivo), req));
  };
}
