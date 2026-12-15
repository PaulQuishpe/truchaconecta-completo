import type { ReservaRepository } from "../../domain/ports/ReservaRepository";

export class EliminarReserva {
  constructor(private readonly repositorio: ReservaRepository) {}

  async ejecutar(id: string): Promise<void> {
    await this.repositorio.eliminar(id);
  }
}
