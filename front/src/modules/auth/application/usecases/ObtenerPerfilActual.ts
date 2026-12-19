import type { Perfil } from "../../domain/entities/Perfil";
import type { AuthRepository } from "../../domain/ports/AuthRepository";

export class ObtenerPerfilActual {
  constructor(private readonly repositorio: AuthRepository) {}

  async ejecutar(): Promise<Perfil | null> {
    return this.repositorio.obtenerPerfilActual();
  }
}
