import type { DatosConfirmacion, EstadoReserva, FilaEntrega, ImagenComprobante, Reserva } from "../entities/Reserva";

export interface ReservaRepository {
  listar(ventaId?: string): Promise<Reserva[]>;
  obtener(id: string): Promise<Reserva | null>;
  crear(ventaId: string, cantidad: number): Promise<Reserva>;
  modificar(id: string, cambios: { cantidad?: number; estado?: EstadoReserva }): Promise<Reserva>;
  confirmar(id: string, datos: Omit<DatosConfirmacion, "fechaEntrega"> & { fechaEntrega: string }): Promise<Reserva>;
  registrarPago(id: string, monto: number): Promise<Reserva>;
  ordenEntrega(ventaId: string): Promise<{ cantidadTotal: number; filas: FilaEntrega[] }>;
}

/** Comprobante en dos pasos: subir la imagen (carpeta privada) y vincularla a la reserva. */
export interface ComprobanteStorage {
  subir(reservaId: string, imagen: ImagenComprobante): Promise<string>;
  vincular(reservaId: string, ruta: string): Promise<Reserva>;
  urlTemporal(ruta: string): Promise<string>;
}
