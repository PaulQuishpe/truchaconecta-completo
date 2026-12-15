import { bd } from "../config/db";
import type { RepositorioSesiones } from "../interfaces/repositorios";

/**
 * Semana 6 · refresh tokens vigentes (tabla trucha.sesiones_refresh).
 * Cada fila es un refresh que todavía se puede usar UNA vez.
 */
export class SesionRepository implements RepositorioSesiones {
  async guardar(jti: string, usuarioId: string, expiraEn: Date): Promise<void> {
    await bd.query("insert into trucha.sesiones_refresh (jti, usuario_id, expira_en) values ($1, $2, $3)", [
      jti,
      usuarioId,
      expiraEn,
    ]);
  }

  async consumir(jti: string): Promise<string | null> {
    // DELETE ... RETURNING es atómico: si dos peticiones usan el mismo refresh a la vez,
    // solo una lo borra y recibe el usuario; la otra recibe null (rotación segura).
    const r = await bd.query(
      "delete from trucha.sesiones_refresh where jti = $1 and expira_en > now() returning usuario_id",
      [jti],
    );
    return r.rows[0]?.usuario_id ?? null;
  }

  async borrarDeUsuario(usuarioId: string): Promise<void> {
    await bd.query("delete from trucha.sesiones_refresh where usuario_id = $1", [usuarioId]);
  }
}
