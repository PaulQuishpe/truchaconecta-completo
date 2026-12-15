import type { ComprobanteStorage } from "../../domain/ports/ComprobanteStorage";
import type { ReservaRepository } from "../../domain/ports/ReservaRepository";

export const TIPOS_COMPROBANTE = ["image/jpeg", "image/png", "image/webp"];

export class SubirComprobante {
  constructor(
    private readonly repositorio: ReservaRepository,
    private readonly almacen: ComprobanteStorage,
  ) {}

  async ejecutar(reserva: { id: string; usuarioId: string }, base64: string, tipo: string): Promise<string> {
    if (!TIPOS_COMPROBANTE.includes(tipo)) throw new Error("El comprobante debe ser una imagen JPG, PNG o WEBP.");
    if (base64.length === 0) throw new Error("La imagen del comprobante está vacía.");
    const ruta = await this.almacen.subir(reserva.usuarioId, reserva.id, base64, tipo);
    await this.repositorio.actualizarComprobante(reserva.id, ruta);
    return ruta;
  }
}
