import bcrypt from "bcryptjs";

import { cerrarBd } from "./config/db";
import { usuarios } from "./composicion";

// Deja una cuenta de administrador con el correo de ADMIN_EMAIL (.env):
//  - si el correo no existe, crea la cuenta con ADMIN_PASSWORD;
//  - si ya existe (por ejemplo, te registraste desde la app), la convierte en administrador.
async function main() {
  const email = (process.env.ADMIN_EMAIL ?? "").trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD ?? "";
  if (!email) throw new Error("Define ADMIN_EMAIL en el archivo .env");

  const existente = await usuarios.buscarPorEmail(email);
  if (existente) {
    if (existente.rol === "admin") {
      console.log(`${email} ya es administrador. No se cambió nada.`);
    } else {
      await usuarios.cambiarRol(existente.id, "admin");
      console.log(`${email} ahora es administrador. Cierra sesión en la app y vuelve a entrar.`);
    }
    return;
  }

  if (password.length < 6) throw new Error("Define ADMIN_PASSWORD (mínimo 6 caracteres) en el archivo .env");
  await usuarios.crear({
    nombre: process.env.ADMIN_NOMBRE ?? "Administrador",
    email,
    passwordHash: await bcrypt.hash(password, 10),
    telefono: "",
    negocio: "Importador",
    rol: "admin",
  });
  console.log(`Administrador creado: ${email}`);
}

main()
  .catch((e) => {
    console.error(e.message);
    process.exitCode = 1;
  })
  .finally(() => cerrarBd());
