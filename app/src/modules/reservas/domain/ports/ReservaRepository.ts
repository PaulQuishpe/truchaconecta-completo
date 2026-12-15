import type { Reserva } from "../entities/Reserva";
import type { DatosReserva } from "../rules/validarReserva";

export interface ReservaRepository {
  /** El negociante recibe solo las suyas; el administrador, todas. */
  obtenerTodas(): Promise<Reserva[]>;
  obtenerPorId(id: string): Promise<Reserva | null>;
  crear(usuarioId: string, datos: DatosReserva): Promise<Reserva>;
  actualizar(id: string, datos: DatosReserva): Promise<Reserva>;
  actualizarComprobante(id: string, ruta: string): Promise<void>;
  eliminar(id: string): Promise<void>;
}
