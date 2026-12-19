import { peticion } from "@/core/api/clienteApi";

import type { Documento, Importacion, NuevaImportacion, VentaDeImportacion } from "../domain/entities/Importacion";
import type { ImportacionRepository } from "../domain/ports/ImportacionRepository";

export class ImportacionRepositoryApi implements ImportacionRepository {
  listar(anio?: number | null, pais?: string | null): Promise<Importacion[]> {
    const p = new URLSearchParams();
    if (anio) p.set("anio", String(anio));
    if (pais) p.set("pais", pais);
    const q = p.toString();
    return peticion<Importacion[]>("GET", `/importaciones/${q ? `?${q}` : ""}`);
  }

  obtener(id: string): Promise<Importacion> {
    return peticion<Importacion>("GET", `/importaciones/${id}/`);
  }

  ventas(id: string): Promise<VentaDeImportacion[]> {
    return peticion<VentaDeImportacion[]>("GET", `/importaciones/${id}/ventas/`);
  }

  registrar(datos: NuevaImportacion): Promise<Importacion> {
    return peticion<Importacion>("POST", "/importaciones/", { ...datos, costo: datos.costo.toFixed(2) });
  }

  actualizar(id: string, datos: Partial<NuevaImportacion>): Promise<Importacion> {
    const cuerpo = datos.costo === undefined ? datos : { ...datos, costo: datos.costo.toFixed(2) };
    return peticion<Importacion>("PATCH", `/importaciones/${id}/`, cuerpo);
  }

  async eliminar(id: string): Promise<void> {
    await peticion<void>("DELETE", `/importaciones/${id}/`);
  }

  subirDocumento(id: string, nombre: string, base64: string): Promise<Documento> {
    return peticion<Documento>("POST", `/importaciones/${id}/documentos/`, { nombre, base64 }, { archivos: true });
  }
}
