import type { Perfil } from "../../domain/entities/Perfil";
import type { AdministradoresRepository } from "../../domain/ports/AdministradoresRepository";
import {
  limpiarAdministrador,
  validarAdministrador,
  type DatosAdministrador,
  type ErroresAdministrador,
} from "../../domain/rules/validarAuth";

export type ResultadoCrearAdministrador = { ok: true; perfil: Perfil } | { ok: false; errores: ErroresAdministrador };

export class ListarAdministradores {
  constructor(private readonly repositorio: AdministradoresRepository) {}

  ejecutar(): Promise<Perfil[]> {
    return this.repositorio.listar();
  }
}

/** Valida en el teléfono (respuesta inmediata); el servidor vuelve a validar y exige ser admin. */
export class CrearAdministrador {
  constructor(private readonly repositorio: AdministradoresRepository) {}

  async ejecutar(datos: DatosAdministrador): Promise<ResultadoCrearAdministrador> {
    const limpios = limpiarAdministrador(datos);
    const errores = validarAdministrador(limpios);
    if (Object.keys(errores).length > 0) return { ok: false, errores };
    return { ok: true, perfil: await this.repositorio.crear(limpios) };
  }
}
