import { Router, type NextFunction, type Request, type RequestHandler, type Response } from "express";

import { authController, loteController, reservaController } from "../composicion";
import { soloAdmin, verificarToken } from "../middlewares/auth";

// Envía a Express los errores de las funciones async.
const a =
  (fn: RequestHandler): RequestHandler =>
  (req: Request, res: Response, next: NextFunction) =>
    Promise.resolve(fn(req, res, next)).catch(next);

const r = Router();

r.get("/salud", (_req, res) => res.json({ app: "TruchaConecta API", ok: true }));

r.post("/auth/registro", a(authController.registro));
r.post("/auth/login", a(authController.login));
r.get("/auth/perfil", verificarToken, a(authController.perfil));

r.get("/lotes", verificarToken, a(loteController.listar));
r.get("/lotes/:id", verificarToken, a(loteController.obtener));
r.post("/lotes", verificarToken, soloAdmin, a(loteController.crear));
r.put("/lotes/:id", verificarToken, soloAdmin, a(loteController.actualizar));
r.delete("/lotes/:id", verificarToken, soloAdmin, a(loteController.eliminar));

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

export default r;
