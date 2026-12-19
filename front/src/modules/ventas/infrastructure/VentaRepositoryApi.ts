import { ErrorApi, peticion } from "@/core/api/clienteApi";

import type { FiltrosVentas, FotoParaSubir, NuevaVenta, Venta } from "../domain/entities/Venta";
import type { VentaRepository } from "../domain/ports/VentaRepository";

/** Arma ?search=&estado= (sin parámetros vacíos). */
export function consultaVentas(f: FiltrosVentas): string {
  const p = new URLSearchParams();
  if (f.texto) p.set("search", f.texto);
  if (f.estado) p.set("estado", f.estado);
  const q = p.toString();
  return q ? `?${q}` : "";
}

/** Implementación HTTP contra Django: /api/lotes/ (la tabla conserva el nombre "lotes"). */
export class VentaRepositoryApi implements VentaRepository {
  buscar(filtros: FiltrosVentas): Promise<Venta[]> {
    return peticion<Venta[]>("GET", `/lotes/${consultaVentas(filtros)}`);
  }

  async obtener(id: string): Promise<Venta | null> {
    try {
      return await peticion<Venta>("GET", `/lotes/${id}/`);
    } catch (e) {
      if (e instanceof ErrorApi && (e.estado === 404 || e.estado === 400)) return null;
      throw e;
    }
  }

  publicar(venta: NuevaVenta): Promise<Venta> {
    return peticion<Venta>("POST", "/lotes/", venta);
  }

  actualizar(id: string, cambios: Partial<NuevaVenta>): Promise<Venta> {
    return peticion<Venta>("PATCH", `/lotes/${id}/`, cambios);
  }

  async eliminar(id: string): Promise<void> {
    await peticion<void>("DELETE", `/lotes/${id}/`);
  }

  /** La foto viaja como base64 en JSON (funciona en todos los Android); el servidor valida JPG/PNG ≤ 2 MB. */
  subirFoto(id: string, foto: FotoParaSubir): Promise<Venta> {
    return peticion<Venta>("POST", `/lotes/${id}/foto/`, { base64: foto.base64, tipo: foto.tipo }, { archivos: true });
  }
}
