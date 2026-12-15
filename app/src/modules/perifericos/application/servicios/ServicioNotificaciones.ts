/**
 * SERVICIO DE NOTIFICACIONES LOCALES
 * Una falla al notificar NUNCA debe impedir guardar un lote o una reserva:
 * por eso devuelve false en vez de lanzar error.
 */
import type { ProveedorNotificaciones } from "../../domain/ports";

export class ServicioNotificaciones {
  constructor(private readonly proveedor: ProveedorNotificaciones) {}

  async avisar(titulo: string, cuerpo: string, segundos = 0): Promise<boolean> {
    try {
      if (!(await this.proveedor.pedirPermiso())) return false;
      await this.proveedor.programar({ titulo, cuerpo, segundos });
      return true;
    } catch {
      return false;
    }
  }
}
