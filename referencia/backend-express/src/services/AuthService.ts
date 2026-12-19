import bcrypt from "bcryptjs";
import { randomUUID } from "crypto";
import jwt from "jsonwebtoken";

import { env } from "../config/env";
import { ErrorHttp, ErrorValidacion } from "../errors";
import type { RepositorioSesiones, RepositorioUsuarios } from "../interfaces/repositorios";
import { aPerfil } from "../repositories/UsuarioRepository";
import type { Perfil } from "../tipos";
import { esEmail, problemasContrasena, texto } from "../validaciones";

/**
 * Semana 6 · JWT con dos tokens
 *  - token (acceso): vive 15 min y se envía en cada petición (Authorization: Bearer ...).
 *  - refresh: vive 7 días y SOLO sirve para pedir un acceso nuevo en /auth/token/refrescar.
 * ROTACIÓN: cada renovación entrega un refresh nuevo y el anterior deja de servir
 * (se borra de trucha.sesiones_refresh).
 *
 * El campo se sigue llamando "token" para no romper la app de la entrega anterior.
 */
export interface ParTokens {
  token: string;
  refresh: string;
}

export type SesionIniciada = ParTokens & { perfil: Perfil };

export class AuthService {
  constructor(
    private readonly usuarios: RepositorioUsuarios,
    private readonly sesiones: RepositorioSesiones,
  ) {}

  /** Firma el par de tokens y registra el refresh como vigente. */
  private async emitir(perfil: Perfil): Promise<ParTokens> {
    const token = jwt.sign({ rol: perfil.rol, tipo: "acceso" }, env.jwtSecret, {
      subject: perfil.id,
      expiresIn: `${env.accesoMinutos}m`,
    });
    const jti = randomUUID();
    const refresh = jwt.sign({ tipo: "refresh" }, env.jwtSecret, {
      subject: perfil.id,
      jwtid: jti,
      audience: "refresh",
      expiresIn: `${env.refreshDias}d`,
    });
    await this.sesiones.guardar(jti, perfil.id, new Date(Date.now() + env.refreshDias * 86_400_000));
    return { token, refresh };
  }

  async registrar(body: Record<string, unknown>): Promise<SesionIniciada> {
    const nombre = texto(body.nombre);
    const email = texto(body.email).toLowerCase();
    const password = typeof body.password === "string" ? body.password : "";
    const telefono = texto(body.telefono);
    const negocio = texto(body.negocio);

    // Se juntan TODOS los problemas antes de responder, para que la app los muestre a la vez.
    const errores: Record<string, string> = {};
    if (nombre.length < 3) errores.nombre = "El nombre debe tener al menos 3 caracteres.";
    if (!esEmail(email)) errores.email = "Escribe un correo válido.";
    const problemas = problemasContrasena(password, { email, nombre });
    if (problemas.length > 0) errores.password = problemas.join(" ");
    if (!/^\d{7,15}$/.test(telefono)) errores.telefono = "El teléfono debe tener entre 7 y 15 dígitos.";
    if (negocio.length < 2) errores.negocio = "Escribe el nombre de tu negocio o criadero.";
    if (Object.keys(errores).length > 0) throw new ErrorValidacion(errores);

    if (await this.usuarios.buscarPorEmail(email)) {
      throw new ErrorHttp(409, "Ese correo ya está registrado.", { email: "Ese correo ya está registrado." });
    }

    // El registro público siempre crea negociantes; el administrador se crea con "npm run seed".
    const fila = await this.usuarios.crear({
      nombre,
      email,
      passwordHash: await bcrypt.hash(password, 10),
      telefono,
      negocio,
      rol: "negociante",
    });
    const perfil = aPerfil(fila);
    return { ...(await this.emitir(perfil)), perfil };
  }

  async iniciarSesion(body: Record<string, unknown>): Promise<SesionIniciada> {
    const email = texto(body.email).toLowerCase();
    const password = typeof body.password === "string" ? body.password : "";
    const fila = await this.usuarios.buscarPorEmail(email);
    const correcta = fila ? await bcrypt.compare(password, fila.password_hash) : false;
    if (!fila || !correcta) throw new ErrorHttp(401, "Correo o contraseña incorrectos.");
    const perfil = aPerfil(fila);
    return { ...(await this.emitir(perfil)), perfil };
  }

  /** POST /auth/token/refrescar: cambia un refresh vigente por un par nuevo (rotación). */
  async refrescar(body: Record<string, unknown>): Promise<ParTokens> {
    const refresh = typeof body.refresh === "string" ? body.refresh : "";
    let datos: jwt.JwtPayload;
    try {
      datos = jwt.verify(refresh, env.jwtSecret, { audience: "refresh" }) as jwt.JwtPayload;
    } catch {
      throw new ErrorHttp(401, "La sesión expiró. Inicia sesión de nuevo.");
    }
    if (typeof datos.jti !== "string" || typeof datos.sub !== "string") {
      throw new ErrorHttp(401, "La sesión expiró. Inicia sesión de nuevo.");
    }

    const dueno = await this.sesiones.consumir(datos.jti);
    if (!dueno) {
      // El refresh tenía firma válida pero ya se había usado: posible robo. Se cierran todas sus sesiones.
      await this.sesiones.borrarDeUsuario(datos.sub);
      throw new ErrorHttp(401, "La sesión expiró. Inicia sesión de nuevo.");
    }

    const fila = await this.usuarios.buscarPorId(dueno);
    if (!fila) throw new ErrorHttp(401, "La sesión ya no es válida.");
    return this.emitir(aPerfil(fila));
  }

  /** POST /auth/logout: invalida el refresh para que no se pueda volver a usar. */
  async cerrarSesion(body: Record<string, unknown>): Promise<void> {
    const refresh = typeof body.refresh === "string" ? body.refresh : "";
    try {
      const datos = jwt.verify(refresh, env.jwtSecret, { audience: "refresh" }) as jwt.JwtPayload;
      if (typeof datos.jti === "string") await this.sesiones.consumir(datos.jti);
    } catch {
      // Un refresh vencido o inválido ya no sirve: no hay nada que cerrar.
    }
  }

  async perfil(id: string): Promise<Perfil> {
    const fila = await this.usuarios.buscarPorId(id);
    if (!fila) throw new ErrorHttp(401, "La sesión ya no es válida.");
    return aPerfil(fila);
  }
}
