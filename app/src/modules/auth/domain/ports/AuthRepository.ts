import type { Perfil } from "../entities/Perfil";
import type { DatosRegistro } from "../rules/validarAuth";

export interface AuthRepository {
  iniciarSesion(email: string, password: string): Promise<Perfil>;
  /** Devuelve null si Supabase exige confirmar el correo antes de entrar. */
  registrar(datos: DatosRegistro): Promise<Perfil | null>;
  cerrarSesion(): Promise<void>;
  obtenerPerfilActual(): Promise<Perfil | null>;
}
