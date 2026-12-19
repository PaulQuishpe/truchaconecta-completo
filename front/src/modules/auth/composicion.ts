import { CerrarSesion } from "./application/usecases/CerrarSesion";
import { IniciarSesion } from "./application/usecases/IniciarSesion";
import { ObtenerPerfilActual } from "./application/usecases/ObtenerPerfilActual";
import { RegistrarNegociante } from "./application/usecases/RegistrarNegociante";
import { AuthRepositoryApi } from "./infrastructure/repositories/AuthRepositoryApi";

// Único lugar donde se decide qué implementación concreta se usa.
// Antes: new AuthRepositorySupabase()  ·  Ahora: el servidor propio.
const repositorio = new AuthRepositoryApi();

export const iniciarSesion = new IniciarSesion(repositorio);
export const registrarNegociante = new RegistrarNegociante(repositorio);
export const cerrarSesion = new CerrarSesion(repositorio);
export const obtenerPerfilActual = new ObtenerPerfilActual(repositorio);
