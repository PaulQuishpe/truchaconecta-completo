import { borrarToken, ErrorApi, guardarSesion, obtenerRefresh, peticion } from "@/core/api/clienteApi";

import type { Perfil } from "../../domain/entities/Perfil";
import type { AuthRepository } from "../../domain/ports/AuthRepository";
import type { DatosRegistro } from "../../domain/rules/validarAuth";

/** Semana 6: el servidor (Django + SimpleJWT) entrega el access (15 min), el refresh (7 días) y el perfil. */
type Sesion = { access: string; refresh: string; perfil: Perfil };

export class AuthRepositoryApi implements AuthRepository {
  async iniciarSesion(email: string, password: string): Promise<Perfil> {
    // publica: un 401 aquí significa "clave incorrecta", no "token vencido": no se intenta renovar.
    const sesion = await peticion<Sesion>("POST", "/auth/token/", { email, password }, { publica: true });
    await guardarSesion({ access: sesion.access, refresh: sesion.refresh });
    return sesion.perfil;
  }

  async registrar(datos: DatosRegistro): Promise<Perfil | null> {
    const sesion = await peticion<Sesion>("POST", "/auth/registro/", datos, { publica: true });
    await guardarSesion({ access: sesion.access, refresh: sesion.refresh });
    return sesion.perfil;
  }

  async cerrarSesion(): Promise<void> {
    // Se avisa al servidor para invalidar el refresh; si no hay red, igual se cierra en el teléfono.
    const refresh = await obtenerRefresh();
    if (refresh) await peticion("POST", "/auth/logout/", { refresh }, { publica: true }).catch(() => undefined);
    await borrarToken();
  }

  async obtenerPerfilActual(): Promise<Perfil | null> {
    try {
      return await peticion<Perfil>("GET", "/auth/perfil/");
    } catch (e) {
      // Sin token o sesión vencida (401): se limpia. Si es otro error (sin red), se conserva la sesión.
      // (El cliente HTTP ya intentó renovar el access con el refresh antes de llegar aquí.)
      if (e instanceof ErrorApi && e.estado === 401) {
        await borrarToken();
        return null;
      }
      throw e;
    }
  }
}
