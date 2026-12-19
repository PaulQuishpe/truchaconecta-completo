import type { Reserva } from "../../domain/entities/Reserva";
import type { ReservaRepository } from "../../domain/ports/ReservaRepository";

export class ObtenerReservaPorId {
  constructor(private readonly repositorio: ReservaRepository) {}

  async ejecutar(id: string): Promise<Reserva | null> {
    return this.repositorio.obtenerPorId(id);
  }
}
