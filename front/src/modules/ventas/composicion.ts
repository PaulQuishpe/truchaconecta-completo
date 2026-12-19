import {
  ActualizarVenta,
  BuscarVentas,
  CerrarVenta,
  EliminarVenta,
  ObtenerVenta,
  PublicarVenta,
  SubirFotoVenta,
} from "./application/casosDeUso";
import { VentaRepositoryApi } from "./infrastructure/VentaRepositoryApi";

// Único lugar donde se elige la implementación concreta (raíz de composición).
const repositorio = new VentaRepositoryApi();

export const buscarVentas = new BuscarVentas(repositorio);
export const obtenerVenta = new ObtenerVenta(repositorio);
export const publicarVenta = new PublicarVenta(repositorio);
export const actualizarVenta = new ActualizarVenta(repositorio);
export const cerrarVenta = new CerrarVenta(repositorio);
export const eliminarVenta = new EliminarVenta(repositorio);
export const subirFotoVenta = new SubirFotoVenta(repositorio);
