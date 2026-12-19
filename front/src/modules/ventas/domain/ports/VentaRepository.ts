import type { FiltrosVentas, FotoParaSubir, NuevaVenta, Venta } from "../entities/Venta";

/** Contrato: la app solo conoce esto, no si los datos vienen de Django u otro servidor (principio D). */
export interface VentaRepository {
  buscar(filtros: FiltrosVentas): Promise<Venta[]>;
  obtener(id: string): Promise<Venta | null>;
  publicar(venta: NuevaVenta): Promise<Venta>;
  actualizar(id: string, cambios: Partial<NuevaVenta>): Promise<Venta>;
  eliminar(id: string): Promise<void>;
  subirFoto(id: string, foto: FotoParaSubir): Promise<Venta>;
}
