import fs from "fs/promises";
import jwt from "jsonwebtoken";
import path from "path";

import { env } from "../config/env";
import { ErrorHttp } from "../errors";
import type { Sesion } from "../tipos";
import { exigir } from "../validaciones";

const EXTENSION: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
const TIPO: Record<string, string> = { jpg: "image/jpeg", png: "image/png", webp: "image/webp" };
const MAX_BASE64 = 7_000_000; // ~5 MB de imagen

// Guarda los comprobantes en disco y entrega enlaces temporales para verlos.
export class ComprobanteService {
  private readonly base = path.resolve(env.carpetaComprobantes);

  /** Convierte una ruta relativa en una ruta del disco, sin permitir salirse de la carpeta. */
  private rutaEnDisco(ruta: string): string {
    const completa = path.resolve(this.base, ruta);
    if (!completa.startsWith(this.base + path.sep)) throw new ErrorHttp(400, "Ruta de comprobante inválida.");
    return completa;
  }

  async guardar(usuarioId: string, reservaId: string, base64: unknown, tipo: unknown): Promise<string> {
    exigir(typeof tipo === "string" && tipo in EXTENSION, "El comprobante debe ser una imagen JPG, PNG o WEBP.");
    exigir(typeof base64 === "string" && base64.length > 0, "La imagen del comprobante está vacía.");
    exigir(base64.length <= MAX_BASE64, "La imagen pesa más de 5 MB.", 413);

    const ruta = `${usuarioId}/${reservaId}-${Date.now()}.${EXTENSION[tipo]}`;
    const destino = this.rutaEnDisco(ruta);
    await fs.mkdir(path.dirname(destino), { recursive: true });
    await fs.writeFile(destino, Buffer.from(base64, "base64"));
    return ruta;
  }

  async existe(ruta: string): Promise<boolean> {
    try {
      await fs.access(this.rutaEnDisco(ruta));
      return true;
    } catch {
      return false;
    }
  }

  /** El dueño o el administrador reciben un enlace que vale 1 hora. */
  urlFirmada(sesion: Sesion, ruta: string, baseUrl: string): string {
    const esDelUsuario = ruta.startsWith(`${sesion.id}/`);
    if (sesion.rol !== "admin" && !esDelUsuario) throw new ErrorHttp(403, "No tienes acceso a este comprobante.");
    const token = jwt.sign({ ruta }, env.jwtSecret, { audience: "comprobante", expiresIn: "1h" });
    return `${baseUrl}/api/comprobantes/archivo/${token}`;
  }

  async archivo(token: string): Promise<{ ruta: string; tipo: string }> {
    let ruta: string;
    try {
      const datos = jwt.verify(token, env.jwtSecret, { audience: "comprobante" }) as { ruta: string };
      ruta = datos.ruta;
    } catch {
      throw new ErrorHttp(401, "El enlace del comprobante venció.");
    }
    const completa = this.rutaEnDisco(ruta);
    if (!(await this.existe(ruta))) throw new ErrorHttp(404, "El comprobante no existe.");
    return { ruta: completa, tipo: TIPO[path.extname(completa).slice(1)] ?? "application/octet-stream" };
  }
}
