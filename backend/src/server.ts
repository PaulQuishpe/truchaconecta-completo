import cors from "cors";
import express, { type NextFunction, type Request, type Response } from "express";

import { env } from "./config/env";
import { manejarErrores, rutaNoEncontrada } from "./middlewares/errorHandler";
import rutas from "./routes";

const app = express();
app.use(cors());
app.use(express.json({ limit: "10mb" })); // el comprobante viaja en base64

// Muestra en la consola cada petición: método, ruta y código de respuesta.
app.use((req: Request, res: Response, next: NextFunction) => {
  res.on("finish", () => console.log(`${req.method} ${req.originalUrl} -> ${res.statusCode}`));
  next();
});

app.use("/api", rutas);
app.use(rutaNoEncontrada);
app.use(manejarErrores);

app.listen(env.puerto, "0.0.0.0", () => {
  console.log(`API de TruchaConecta en http://localhost:${env.puerto}/api/salud`);
});
