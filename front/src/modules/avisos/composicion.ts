import { MarcarAvisoLeido, MarcarTodosLeidos, ObtenerAvisos, RegistrarCelular } from "./application/casosDeUso";
import { AvisoRepositoryApi } from "./infrastructure/AvisoRepositoryApi";
import { TokenPushExpo } from "./infrastructure/TokenPushExpo";

const repositorio = new AvisoRepositoryApi();

export const obtenerAvisos = new ObtenerAvisos(repositorio);
export const marcarAvisoLeido = new MarcarAvisoLeido(repositorio);
export const marcarTodosLeidos = new MarcarTodosLeidos(repositorio);
export const registrarCelular = new RegistrarCelular(repositorio, new TokenPushExpo());
