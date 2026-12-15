import type { AuthRepository } from "../../domain/ports/AuthRepository";

export class CerrarSesion {
  constructor(private readonly repositorio: AuthRepository) {}

  async ejecutar(): Promise<void> {
    await this.repositorio.cerrarSesion();
  }
}
