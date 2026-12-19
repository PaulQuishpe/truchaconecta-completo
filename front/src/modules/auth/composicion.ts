import { CrearAdministrador, ListarAdministradores } from "./application/usecases/Administradores";
import { CerrarSesion } from "./application/usecases/CerrarSesion";
import { IniciarSesion } from "./application/usecases/IniciarSesion";
import { ObtenerPerfilActual } from "./application/usecases/ObtenerPerfilActual";
import { RegistrarNegociante } from "./application/usecases/RegistrarNegociante";
import { AdministradoresRepositoryApi } from "./infrastructure/repositories/AdministradoresRepositoryApi";
import { AuthRepositoryApi } from "./infrastructure/repositories/AuthRepositoryApi";

// Único lugar donde se decide qué implementación concreta se usa.
// Antes: new AuthRepositorySupabase()  ·  Ahora: el servidor propio.
const repositorio = new AuthRepositoryApi();

export const iniciarSesion = new IniciarSesion(repositorio);
export const registrarNegociante = new RegistrarNegociante(repositorio);
export const cerrarSesion = new CerrarSesion(repositorio);
export const obtenerPerfilActual = new ObtenerPerfilActual(repositorio);

const administradores = new AdministradoresRepositoryApi();
export const listarAdministradores = new ListarAdministradores(administradores);
export const crearAdministrador = new CrearAdministrador(administradores);
