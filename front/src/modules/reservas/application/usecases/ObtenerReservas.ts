import type { Reserva } from "../../domain/entities/Reserva";
import type { ReservaRepository } from "../../domain/ports/ReservaRepository";

export class ObtenerReservas {
  constructor(private readonly repositorio: ReservaRepository) {}

  async ejecutar(): Promise<Reserva[]> {
    return this.repositorio.obtenerTodas();
  }
}
