import { borrarToken, ErrorApi, guardarToken, peticion } from "@/core/api/clienteApi";

import type { Perfil } from "../../domain/entities/Perfil";
import type { AuthRepository } from "../../domain/ports/AuthRepository";
import type { DatosRegistro } from "../../domain/rules/validarAuth";

type Sesion = { token: string; perfil: Perfil };

export class AuthRepositoryApi implements AuthRepository {
  async iniciarSesion(email: string, password: string): Promise<Perfil> {
    const sesion = await peticion<Sesion>("POST", "/auth/login", { email, password });
    await guardarToken(sesion.token);
    return sesion.perfil;
  }

  async registrar(datos: DatosRegistro): Promise<Perfil | null> {
    const sesion = await peticion<Sesion>("POST", "/auth/registro", datos);
    await guardarToken(sesion.token);
    return sesion.perfil;
  }

  async cerrarSesion(): Promise<void> {
    await borrarToken();
  }

  async obtenerPerfilActual(): Promise<Perfil | null> {
    try {
      return await peticion<Perfil>("GET", "/auth/perfil");
    } catch (e) {
      // Sin token o token vencido (401): se limpia. Si es otro error (sin red), se conserva la sesión.
      if (e instanceof ErrorApi && e.estado === 401) {
        await borrarToken();
        return null;
      }
      throw e;
    }
  }
}
