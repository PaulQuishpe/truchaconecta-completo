import type { Perfil } from "../../domain/entities/Perfil";
import type { AuthRepository } from "../../domain/ports/AuthRepository";
import { validarLogin, type DatosLogin, type ErroresLogin } from "../../domain/rules/validarAuth";

export type ResultadoIniciarSesion =
  { ok: true; perfil: Perfil } | { ok: false; errores: ErroresLogin };

export class IniciarSesion {
  constructor(private readonly repositorio: AuthRepository) {}

  async ejecutar(datos: DatosLogin): Promise<ResultadoIniciarSesion> {
    const limpios = { email: datos.email.trim().toLowerCase(), password: datos.password };
    const errores = validarLogin(limpios);
    if (Object.keys(errores).length > 0) return { ok: false, errores };
    const perfil = await this.repositorio.iniciarSesion(limpios.email, limpios.password);
    return { ok: true, perfil };
  }
}
