import type { Importacion } from "../domain/entities/Importacion";
import type { ImportacionRepository } from "../domain/ports/ImportacionRepository";
import { aNuevaImportacion, validarImportacion, type DatosImportacion, type ErroresImportacion } from "../domain/rules/validarImportacion";

export type ResultadoImportacion = { ok: true; importacion: Importacion } | { ok: false; errores: ErroresImportacion };

export class ObtenerImportaciones {
  constructor(private readonly repo: ImportacionRepository) {}
  ejecutar(anio?: number | null, pais?: string | null) {
    return this.repo.listar(anio, pais);
  }
}

export class ObtenerImportacion {
  constructor(private readonly repo: ImportacionRepository) {}
  async ejecutar(id: string) {
    const [importacion, ventas] = await Promise.all([this.repo.obtener(id), this.repo.ventas(id)]);
    return { importacion, ventas };
  }
}

export class RegistrarImportacion {
  constructor(private readonly repo: ImportacionRepository) {}
  async ejecutar(datos: DatosImportacion): Promise<ResultadoImportacion> {
    const errores = validarImportacion(datos);
    if (Object.keys(errores).length) return { ok: false, errores };
    return { ok: true, importacion: await this.repo.registrar(aNuevaImportacion(datos)) };
  }
}

export class ActualizarImportacion {
  constructor(private readonly repo: ImportacionRepository) {}
  async ejecutar(id: string, datos: DatosImportacion): Promise<ResultadoImportacion> {
    const errores = validarImportacion(datos);
    if (Object.keys(errores).length) return { ok: false, errores };
    return { ok: true, importacion: await this.repo.actualizar(id, aNuevaImportacion(datos)) };
  }
}

export class EliminarImportacion {
  constructor(private readonly repo: ImportacionRepository) {}
  ejecutar(id: string) {
    return this.repo.eliminar(id);
  }
}

export class AdjuntarDocumento {
  constructor(private readonly repo: ImportacionRepository) {}
  ejecutar(id: string, nombre: string, base64: string) {
    return this.repo.subirDocumento(id, nombre.trim() || "Documento", base64);
  }
}
