import {
  AdjuntarComprobante,
  CambiarCantidad,
  CambiarEstado,
  CancelarReserva,
  ConfirmarReserva,
  ObtenerReserva,
  ObtenerReservas,
  OrdenDeEntrega,
  RegistrarPago,
  Reservar,
  VerComprobante,
} from "./application/casosDeUso";
import { ReservaRepositoryApi } from "./infrastructure/ReservaRepositoryApi";

const repositorio = new ReservaRepositoryApi();

export const obtenerReservas = new ObtenerReservas(repositorio);
export const obtenerReserva = new ObtenerReserva(repositorio);
export const reservar = new Reservar(repositorio);
export const cambiarCantidad = new CambiarCantidad(repositorio);
export const cancelarReserva = new CancelarReserva(repositorio);
export const confirmarReserva = new ConfirmarReserva(repositorio);
export const registrarPago = new RegistrarPago(repositorio);
export const cambiarEstado = new CambiarEstado(repositorio);
export const ordenDeEntrega = new OrdenDeEntrega(repositorio);
export const adjuntarComprobante = new AdjuntarComprobante(repositorio);
export const verComprobante = new VerComprobante(repositorio);
