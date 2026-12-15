import os from "os";

import { crearApp } from "./app";
import { construirControladores, dependenciasReales } from "./composicion";
import { env } from "./config/env";

/** IP de esta computadora en la red Wi-Fi: es la que debe usar el celular (no "localhost"). */
function ipRedLocal(): string {
  for (const interfaces of Object.values(os.networkInterfaces())) {
    for (const i of interfaces ?? []) {
      if (i.family === "IPv4" && !i.internal) return i.address;
    }
  }
  return "127.0.0.1";
}

const app = crearApp(construirControladores(dependenciasReales));

app.listen(env.puerto, "0.0.0.0", () => {
  const ip = ipRedLocal();
  console.log(`API de TruchaConecta en http://localhost:${env.puerto}/api/salud`);
  console.log(`Swagger:               http://localhost:${env.puerto}/api/docs/`);
  console.log(`Desde el celular:      http://${ip}:${env.puerto}/api/docs/`);
  console.log(`En el .env de la app:  EXPO_PUBLIC_API_URL=http://${ip}:${env.puerto}/api`);
});
