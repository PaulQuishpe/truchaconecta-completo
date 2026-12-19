import {
  ActualizarImportacion,
  AdjuntarDocumento,
  EliminarImportacion,
  ObtenerImportacion,
  ObtenerImportaciones,
  RegistrarImportacion,
} from "./application/casosDeUso";
import { ImportacionRepositoryApi } from "./infrastructure/ImportacionRepositoryApi";

const repositorio = new ImportacionRepositoryApi();

export const obtenerImportaciones = new ObtenerImportaciones(repositorio);
export const obtenerImportacion = new ObtenerImportacion(repositorio);
export const registrarImportacion = new RegistrarImportacion(repositorio);
export const actualizarImportacion = new ActualizarImportacion(repositorio);
export const eliminarImportacion = new EliminarImportacion(repositorio);
export const adjuntarDocumento = new AdjuntarDocumento(repositorio);
