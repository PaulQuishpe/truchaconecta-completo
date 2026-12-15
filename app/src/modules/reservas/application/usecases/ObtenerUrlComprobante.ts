import type { ComprobanteStorage } from "../../domain/ports/ComprobanteStorage";

export class ObtenerUrlComprobante {
  constructor(private readonly almacen: ComprobanteStorage) {}

  async ejecutar(ruta: string): Promise<string> {
    return this.almacen.obtenerUrl(ruta);
  }
}
