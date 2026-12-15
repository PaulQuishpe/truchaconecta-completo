import { bd } from "../config/db";
import type { Perfil, Rol } from "../tipos";
import type { Consulta } from "./consulta";

export interface UsuarioFila {
  id: string;
  nombre: string;
  email: string;
  telefono: string | null;
  negocio: string | null;
  rol: Rol;
  password_hash: string;
}

export const aPerfil = (f: UsuarioFila): Perfil => ({
  id: f.id,
  nombre: f.nombre,
  email: f.email,
  telefono: f.telefono ?? "",
  negocio: f.negocio ?? "",
  rol: f.rol,
});

export class UsuarioRepository {
  async buscarPorEmail(email: string, c: Consulta = bd): Promise<UsuarioFila | null> {
    const r = await c.query<UsuarioFila>("select * from trucha.usuarios where email = $1", [email]);
    return r.rows[0] ?? null;
  }

  async buscarPorId(id: string, c: Consulta = bd): Promise<UsuarioFila | null> {
    const r = await c.query<UsuarioFila>("select * from trucha.usuarios where id = $1", [id]);
    return r.rows[0] ?? null;
  }

  async cambiarRol(id: string, rol: Rol, c: Consulta = bd): Promise<void> {
    await c.query("update trucha.usuarios set rol = $2 where id = $1", [id, rol]);
  }

  async crear(
    d: { nombre: string; email: string; passwordHash: string; telefono: string; negocio: string; rol: Rol },
    c: Consulta = bd,
  ): Promise<UsuarioFila> {
    const r = await c.query<UsuarioFila>(
      `insert into trucha.usuarios (nombre, email, password_hash, telefono, negocio, rol)
       values ($1, $2, $3, $4, $5, $6) returning *`,
      [d.nombre, d.email, d.passwordHash, d.telefono, d.negocio, d.rol],
    );
    return r.rows[0];
  }
}
