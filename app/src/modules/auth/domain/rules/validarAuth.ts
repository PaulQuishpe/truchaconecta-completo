import { esEmail } from "../../../../shared/dominio/validaciones";

export type DatosLogin = { email: string; password: string };
export type ErroresLogin = Partial<Record<keyof DatosLogin, string>>;

export type DatosRegistro = {
  nombre: string;
  email: string;
  password: string;
  telefono: string;
  negocio: string;
};
export type ErroresRegistro = Partial<Record<keyof DatosRegistro, string>>;

export function validarLogin(datos: DatosLogin): ErroresLogin {
  const errores: ErroresLogin = {};
  if (!esEmail(datos.email)) errores.email = "Escribe un correo válido.";
  if (datos.password.length === 0) errores.password = "Escribe tu contraseña.";
  return errores;
}

/** Mismas contraseñas comunes que rechaza el servidor. */
const CONTRASENAS_COMUNES = ["12345678", "123456789", "1234567890", "password", "password1", "contraseña", "contrasena", "qwerty123", "11111111", "00000000", "abc12345", "admin123", "trucha123", "ecuador123", "87654321", "abcdefgh"];

/**
 * Semana 6: reglas de contraseña (las mismas que aplica el servidor; el servidor SIEMPRE
 * vuelve a validar). Mínimo 8, no solo números, no común.
 */
export function problemaContrasena(password: string): string | undefined {
  if (password.length < 8) return "La contraseña debe tener al menos 8 caracteres.";
  if (/^\d+$/.test(password)) return "La contraseña no puede tener solo números.";
  if (CONTRASENAS_COMUNES.includes(password.toLowerCase())) return "Esa contraseña es demasiado común.";
  return undefined;
}

export function validarRegistro(datos: DatosRegistro): ErroresRegistro {
  const errores: ErroresRegistro = {};
  if (datos.nombre.trim().length < 3) errores.nombre = "El nombre debe tener al menos 3 caracteres.";
  if (!esEmail(datos.email)) errores.email = "Escribe un correo válido.";
  const problema = problemaContrasena(datos.password);
  if (problema) errores.password = problema;
  if (!/^\d{7,15}$/.test(datos.telefono.trim())) errores.telefono = "El teléfono debe tener entre 7 y 15 dígitos.";
  if (datos.negocio.trim().length < 2) errores.negocio = "Escribe el nombre de tu negocio o criadero.";
  return errores;
}

export function limpiarRegistro(datos: DatosRegistro): DatosRegistro {
  return {
    nombre: datos.nombre.trim(),
    email: datos.email.trim().toLowerCase(),
    password: datos.password,
    telefono: datos.telefono.trim(),
    negocio: datos.negocio.trim(),
  };
}
