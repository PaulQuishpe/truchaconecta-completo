import type { Reserva } from "../../domain/entities/Reserva";
import type { ReservaRepository } from "../../domain/ports/ReservaRepository";
import { limpiarReserva, validarReserva, type DatosReserva, type ErroresReserva } from "../../domain/rules/validarReserva";

export type ResultadoReserva = { ok: true; reserva: Reserva } | { ok: false; errores: ErroresReserva };

export class CrearReserva {
  constructor(private readonly repositorio: ReservaRepository) {}

  async ejecutar(usuarioId: string, datos: DatosReserva, tieneComprobante: boolean): Promise<ResultadoReserva> {
    // Una reserva nueva siempre nace pendiente y sin fecha de entrega: eso lo decide el administrador.
    const limpios = limpiarReserva({ ...datos, estado: "pendiente", fechaEntregaEstimada: "" });
    const errores = validarReserva(limpios, { tieneComprobante });
    if (Object.keys(errores).length > 0) return { ok: false, errores };
    const reserva = await this.repositorio.crear(usuarioId, limpios);
    return { ok: true, reserva };
  }
}
