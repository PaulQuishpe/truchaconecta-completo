import type { Perfil } from "../entities/Perfil";
import type { DatosAdministrador } from "../rules/validarAuth";

/**
 * Puerto aparte del de sesión (principio I: interfaces pequeñas). Solo lo usa la pantalla
 * «Administradores», a la que únicamente entra un administrador.
 */
export interface AdministradoresRepository {
  listar(): Promise<Perfil[]>;
  crear(datos: DatosAdministrador): Promise<Perfil>;
}
