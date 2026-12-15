import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

import { env } from "../config/env";
import { ErrorHttp } from "../errors";
import { aPerfil, type UsuarioRepository } from "../repositories/UsuarioRepository";
import type { Perfil } from "../tipos";
import { esEmail, exigir, texto } from "../validaciones";

export class AuthService {
  constructor(private readonly usuarios: UsuarioRepository) {}

  private firmar(perfil: Perfil): string {
    return jwt.sign({ rol: perfil.rol }, env.jwtSecret, { subject: perfil.id, expiresIn: "7d" });
  }

  async registrar(body: Record<string, unknown>): Promise<{ token: string; perfil: Perfil }> {
    const nombre = texto(body.nombre);
    const email = texto(body.email).toLowerCase();
    const password = typeof body.password === "string" ? body.password : "";
    const telefono = texto(body.telefono);
    const negocio = texto(body.negocio);

    exigir(nombre.length >= 3, "El nombre debe tener al menos 3 caracteres.");
    exigir(esEmail(email), "Escribe un correo válido.");
    exigir(password.length >= 6, "La contraseña debe tener al menos 6 caracteres.");
    exigir(/^\d{7,15}$/.test(telefono), "El teléfono debe tener entre 7 y 15 dígitos.");
    exigir(negocio.length >= 2, "Escribe el nombre de tu negocio o criadero.");

    exigir(!(await this.usuarios.buscarPorEmail(email)), "Ese correo ya está registrado.", 409);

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
    return { token: this.firmar(perfil), perfil };
  }

  async iniciarSesion(body: Record<string, unknown>): Promise<{ token: string; perfil: Perfil }> {
    const email = texto(body.email).toLowerCase();
    const password = typeof body.password === "string" ? body.password : "";
    const fila = await this.usuarios.buscarPorEmail(email);
    const correcta = fila ? await bcrypt.compare(password, fila.password_hash) : false;
    if (!fila || !correcta) throw new ErrorHttp(401, "Correo o contraseña incorrectos.");
    const perfil = aPerfil(fila);
    return { token: this.firmar(perfil), perfil };
  }

  async perfil(id: string): Promise<Perfil> {
    const fila = await this.usuarios.buscarPorId(id);
    if (!fila) throw new ErrorHttp(401, "La sesión ya no es válida.");
    return aPerfil(fila);
  }
}
