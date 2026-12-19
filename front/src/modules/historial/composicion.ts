import { ObtenerCriaderos, ObtenerHistorialCompras, ObtenerHistorialVentas } from "./application/casosDeUso";
import { HistorialRepositoryApi } from "./infrastructure/HistorialRepositoryApi";

const repositorio = new HistorialRepositoryApi();

export const obtenerHistorialCompras = new ObtenerHistorialCompras(repositorio);
export const obtenerHistorialVentas = new ObtenerHistorialVentas(repositorio);
export const obtenerCriaderos = new ObtenerCriaderos(repositorio);
