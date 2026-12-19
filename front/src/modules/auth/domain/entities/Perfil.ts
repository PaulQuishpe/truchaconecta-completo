export type Rol = "admin" | "negociante";

export interface Perfil {
  id: string;
  nombre: string;
  email: string;
  telefono: string;
  negocio: string;
  rol: Rol;
}
