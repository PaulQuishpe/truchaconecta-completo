import { randomBytes } from "crypto";
import fs from "fs/promises";
import path from "path";

import { ErrorHttp } from "../errors";
import type { AlmacenArchivos } from "../interfaces/repositorios";

/**
 * Guarda las fotos de los lotes en una carpeta del servidor (MEDIA_DIR, por defecto "media/").
 * La base de datos solo guarda la RUTA relativa, nunca la imagen.
 */
export class AlmacenArchivosDisco implements AlmacenArchivos {
  private readonly base: string;

  constructor(carpeta: string) {
    this.base = path.resolve(carpeta);
  }

  /** Convierte la ruta relativa en ruta del disco, sin permitir salirse de la carpeta ("../"). */
  private enDisco(ruta: string): string {
    const completa = path.resolve(this.base, ruta);
    if (!completa.startsWith(this.base + path.sep)) throw new ErrorHttp(400, "Ruta de archivo inválida.");
    return completa;
  }

  async guardar(carpeta: string, nombreBase: string, extension: string, contenido: Buffer): Promise<string> {
    // NUNCA se usa el nombre que envía el celular. El código aleatorio evita que el teléfono
    // muestre una foto vieja guardada en caché.
    const ruta = `${carpeta}/${nombreBase}-${randomBytes(4).toString("hex")}.${extension}`;
    const destino = this.enDisco(ruta);
    await fs.mkdir(path.dirname(destino), { recursive: true });
    await fs.writeFile(destino, contenido);
    return ruta;
  }

  async borrar(ruta: string): Promise<void> {
    await fs.rm(this.enDisco(ruta), { force: true });
  }
}
