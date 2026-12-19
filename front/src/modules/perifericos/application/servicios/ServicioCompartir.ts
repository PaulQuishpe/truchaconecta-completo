/** SERVICIO DE COMPARTIR: abre el menú del sistema. Si falla o el usuario cierra, devuelve false. */
import type { Compartidor, MensajeCompartido } from "../../domain/ports";

export class ServicioCompartir {
  constructor(private readonly compartidor: Compartidor) {}

  async compartir(mensaje: MensajeCompartido): Promise<boolean> {
    try {
      return await this.compartidor.compartir(mensaje);
    } catch {
      return false;
    }
  }
}
