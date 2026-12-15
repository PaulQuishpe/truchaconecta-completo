/**
 * Se ejecuta antes de cada archivo de pruebas. Las pruebas NUNCA tocan la base real:
 * usan repositorios en memoria (test/memoria.ts). Estas variables solo existen para que
 * config/env.ts no se detenga por falta de .env.
 */
import fs from "fs";
import os from "os";
import path from "path";

const temporal = fs.mkdtempSync(path.join(os.tmpdir(), "trucha-pruebas-"));
process.env.DATABASE_URL = "postgresql://pruebas:pruebas@127.0.0.1:1/no-se-usa";
process.env.JWT_SECRET = "clave-solo-para-pruebas-automaticas";
process.env.MEDIA_DIR = path.join(temporal, "media");
process.env.UPLOADS_DIR = path.join(temporal, "uploads");
