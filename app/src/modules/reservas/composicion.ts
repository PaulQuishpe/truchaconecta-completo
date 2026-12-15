import { ActualizarReserva } from "./application/usecases/ActualizarReserva";
import { CrearReserva } from "./application/usecases/CrearReserva";
import { EliminarReserva } from "./application/usecases/EliminarReserva";
import { ObtenerReservaPorId } from "./application/usecases/ObtenerReservaPorId";
import { ObtenerReservas } from "./application/usecases/ObtenerReservas";
import { ObtenerUrlComprobante } from "./application/usecases/ObtenerUrlComprobante";
import { SubirComprobante } from "./application/usecases/SubirComprobante";
import { ComprobanteStorageApi } from "./infrastructure/repositories/ComprobanteStorageApi";
import { ReservaRepositoryApi } from "./infrastructure/repositories/ReservaRepositoryApi";

// Único lugar donde se decide qué implementaciones concretas se usan.
// Antes: ...Supabase  ·  Ahora: el servidor propio.
const repositorio = new ReservaRepositoryApi();
const almacen = new ComprobanteStorageApi();

export const crearReserva = new CrearReserva(repositorio);
export const actualizarReserva = new ActualizarReserva(repositorio);
export const obtenerReservas = new ObtenerReservas(repositorio);
export const obtenerReservaPorId = new ObtenerReservaPorId(repositorio);
export const eliminarReserva = new EliminarReserva(repositorio);
export const subirComprobante = new SubirComprobante(repositorio, almacen);
export const obtenerUrlComprobante = new ObtenerUrlComprobante(almacen);
