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

export function validarRegistro(datos: DatosRegistro): ErroresRegistro {
  const errores: ErroresRegistro = {};
  if (datos.nombre.trim().length < 3) errores.nombre = "El nombre debe tener al menos 3 caracteres.";
  if (!esEmail(datos.email)) errores.email = "Escribe un correo válido.";
  if (datos.password.length < 6) errores.password = "La contraseña debe tener al menos 6 caracteres.";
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
