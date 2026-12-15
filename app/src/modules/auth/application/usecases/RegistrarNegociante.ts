import type { Perfil } from "../../domain/entities/Perfil";
import type { AuthRepository } from "../../domain/ports/AuthRepository";
import {
  limpiarRegistro,
  validarRegistro,
  type DatosRegistro,
  type ErroresRegistro,
} from "../../domain/rules/validarAuth";

export type ResultadoRegistrar =
  { ok: true; perfil: Perfil | null } | { ok: false; errores: ErroresRegistro };

export class RegistrarNegociante {
  constructor(private readonly repositorio: AuthRepository) {}

  async ejecutar(datos: DatosRegistro): Promise<ResultadoRegistrar> {
    const limpios = limpiarRegistro(datos);
    const errores = validarRegistro(limpios);
    if (Object.keys(errores).length > 0) return { ok: false, errores };
    const perfil = await this.repositorio.registrar(limpios);
    return { ok: true, perfil };
  }
}
