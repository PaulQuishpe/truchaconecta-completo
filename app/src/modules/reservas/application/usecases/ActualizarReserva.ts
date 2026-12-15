import type { ReservaRepository } from "../../domain/ports/ReservaRepository";
import { limpiarReserva, validarReserva, type DatosReserva } from "../../domain/rules/validarReserva";
import type { ResultadoReserva } from "./CrearReserva";

export class ActualizarReserva {
  constructor(private readonly repositorio: ReservaRepository) {}

  async ejecutar(
    id: string,
    datos: DatosReserva,
    contexto: { esAdmin: boolean; tieneComprobante: boolean },
  ): Promise<ResultadoReserva> {
    // El negociante solo puede dejarla pendiente o cancelarla, sin tocar la fecha de entrega.
    const base = contexto.esAdmin
      ? datos
      : {
          ...datos,
          estado: datos.estado === "cancelada" ? ("cancelada" as const) : ("pendiente" as const),
          fechaEntregaEstimada: "",
        };
    const limpios = limpiarReserva(base);
    const errores = validarReserva(limpios, { tieneComprobante: contexto.tieneComprobante });
    if (Object.keys(errores).length > 0) return { ok: false, errores };
    const reserva = await this.repositorio.actualizar(id, limpios);
    return { ok: true, reserva };
  }
}
