import { Router, type NextFunction, type Request, type RequestHandler, type Response } from "express";
import multer from "multer";

import type { Controladores } from "../composicion";
import { env } from "../config/env";
import { soloAdmin, verificarToken } from "../middlewares/auth";
import { limiteIntentos } from "../middlewares/limiteIntentos";

// Envía a Express los errores de las funciones async.
const a =
  (fn: RequestHandler): RequestHandler =>
  (req: Request, res: Response, next: NextFunction) =>
    Promise.resolve(fn(req, res, next)).catch(next);

export interface OpcionesRutas {
  limiteLogin?: number;
  limiteRegistro?: number;
}

/**
 * MAPA DE LA API (todo bajo /api)
 *   GET  /salud                       comprobar que el servidor responde
 *   POST /auth/registro               crear cuenta de negociante (máx. 10/min por IP)
 *   POST /auth/login                  iniciar sesión -> { token, refresh, perfil } (máx. 5/min por IP)
 *   POST /auth/token/refrescar        cambiar el refresh por un par nuevo (rotación)
 *   POST /auth/logout                 invalidar el refresh
 *   GET  /auth/perfil                 datos del usuario del token
 *   GET  /lotes?search=&estado=&page= listar (con page: paginado de 20)
 *   POST /lotes/:id/foto              subir la foto del lote (multipart, campo "foto")
 *   ...                               CRUD de lotes y reservas, comprobantes
 *   GET  /docs                        documentación Swagger
 */
export function crearRutas(c: Controladores, opciones: OpcionesRutas = {}): Router {
  const { authController, loteController, reservaController } = c;
  const r = Router();

  // Semana 7: la foto llega como multipart/form-data y se guarda en memoria. Multer acepta
  // hasta 10 MB para poder RESPONDER con un mensaje claro: si cortara la subida a los 2 MB,
  // el celular solo vería "no se pudo conectar". El límite real (2 MB) lo aplica el servicio.
  const recibirFoto = multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024, files: 1 } }).single("foto");

  r.get("/salud", (_req, res) => res.json({ app: "TruchaConecta API", ok: true }));

  r.post("/auth/registro", limiteIntentos({ maximo: opciones.limiteRegistro ?? env.limiteRegistro }), a(authController.registro));
  r.post("/auth/login", limiteIntentos({ maximo: opciones.limiteLogin ?? env.limiteLogin }), a(authController.login));
  r.post("/auth/token/refrescar", a(authController.refrescar));
  r.post("/auth/logout", a(authController.logout));
  r.get("/auth/perfil", verificarToken, a(authController.perfil));

  r.get("/lotes", verificarToken, a(loteController.listar));
  r.get("/lotes/:id", verificarToken, a(loteController.obtener));
  r.post("/lotes", verificarToken, soloAdmin, a(loteController.crear));
  r.put("/lotes/:id", verificarToken, soloAdmin, a(loteController.actualizar));
  r.delete("/lotes/:id", verificarToken, soloAdmin, a(loteController.eliminar));
  r.post("/lotes/:id/foto", verificarToken, soloAdmin, recibirFoto, a(loteController.subirFoto));

  r.get("/reservas", verificarToken, a(reservaController.listar));
  r.get("/reservas/:id", verificarToken, a(reservaController.obtener));
  r.post("/reservas", verificarToken, a(reservaController.crear));
  r.put("/reservas/:id", verificarToken, a(reservaController.actualizar));
  r.delete("/reservas/:id", verificarToken, a(reservaController.eliminar));
  r.patch("/reservas/:id/comprobante", verificarToken, a(reservaController.vincularComprobante));

  r.post("/comprobantes", verificarToken, a(reservaController.subirComprobante));
  r.get("/comprobantes/url", verificarToken, a(reservaController.urlComprobante));
  // Sin cabecera de sesión: lo protege el enlace temporal firmado (así <Image> puede cargarlo).
  r.get("/comprobantes/archivo/:token", a(reservaController.archivoComprobante));

  return r;
}
