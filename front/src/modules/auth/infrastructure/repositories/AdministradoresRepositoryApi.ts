import { peticion } from "@/core/api/clienteApi";

import type { Perfil } from "../../domain/entities/Perfil";
import type { AdministradoresRepository } from "../../domain/ports/AdministradoresRepository";
import type { DatosAdministrador } from "../../domain/rules/validarAuth";

/** /api/auth/administradores/ — el servidor responde 403 si quien llama no es administrador. */
export class AdministradoresRepositoryApi implements AdministradoresRepository {
  listar(): Promise<Perfil[]> {
    return peticion<Perfil[]>("GET", "/auth/administradores/");
  }

  crear(datos: DatosAdministrador): Promise<Perfil> {
    return peticion<Perfil>("POST", "/auth/administradores/", datos);
  }
}
