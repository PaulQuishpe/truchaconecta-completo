import cors from "cors";
import express, { type NextFunction, type Request, type Response } from "express";
import path from "path";
import swaggerUi from "swagger-ui-express";

import type { Controladores } from "./composicion";
import { env } from "./config/env";
import { especificacionOpenApi } from "./docs/openapi";
import { manejarErrores, rutaNoEncontrada } from "./middlewares/errorHandler";
import { crearRutas, type OpcionesRutas } from "./routes";

/**
 * Arma la aplicación Express SIN encenderla. server.ts la enciende con las piezas reales;
 * las pruebas la usan con repositorios en memoria (supertest), sin base de datos ni red.
 */
export function crearApp(controladores: Controladores, opciones: OpcionesRutas & { registrarPeticiones?: boolean } = {}) {
  const app = express();
  app.use(cors());
  app.use(express.json({ limit: "10mb" })); // el comprobante viaja en base64

  // Muestra en la consola cada petición: método, ruta y código de respuesta.
  if (opciones.registrarPeticiones ?? true) {
    app.use((req: Request, res: Response, next: NextFunction) => {
      res.on("finish", () => console.log(`${req.method} ${req.originalUrl} -> ${res.statusCode}`));
      next();
    });
  }

  // Semana 7: las fotos de los lotes se publican en /media/lotes/<archivo>.
  app.use("/media", express.static(path.resolve(env.carpetaMedia), { fallthrough: true }));

  // Semana 6: documentación interactiva. Los archivos de Swagger UI vienen dentro del paquete,
  // así que /api/docs abre aunque el aula no tenga internet.
  app.get("/api/schema", (_req, res) => res.json(especificacionOpenApi));
  app.use("/api/docs", swaggerUi.serve, swaggerUi.setup(especificacionOpenApi, { customSiteTitle: "API TruchaConecta" }));
  app.get("/", (_req, res) => res.redirect("/api/docs/"));

  app.use("/api", crearRutas(controladores, opciones));
  app.use(rutaNoEncontrada);
  app.use(manejarErrores);
  return app;
}
