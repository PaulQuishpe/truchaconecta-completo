import { ErrorApi, peticion } from "@/core/api/clienteApi";

import type { Reserva } from "../../domain/entities/Reserva";
import type { ReservaRepository } from "../../domain/ports/ReservaRepository";
import type { DatosReserva } from "../../domain/rules/validarReserva";

function aCuerpo(d: DatosReserva) {
  return {
    loteId: d.loteId,
    cantidad: Number(d.cantidad),
    metodoPago: d.metodoPago,
    requiereFactura: d.requiereFactura,
    facturaNombre: d.facturaNombre,
    facturaIdentificacion: d.facturaIdentificacion,
    facturaEmail: d.facturaEmail,
    ubicacionEntrega: d.ubicacionEntrega,
    // Semana 7: sin coordenadas se envía null (el servidor las guarda vacías).
    latitud: d.latitud ? Number(d.latitud) : null,
    longitud: d.longitud ? Number(d.longitud) : null,
  };
}

export class ReservaRepositoryApi implements ReservaRepository {
  obtenerTodas(): Promise<Reserva[]> {
    return peticion<Reserva[]>("GET", "/reservas/");
  }

  async obtenerPorId(id: string): Promise<Reserva | null> {
    try {
      return await peticion<Reserva>("GET", `/reservas/${id}/`);
    } catch (e) {
      // 404 = no existe o es de otro negociante (el servidor no distingue, a propósito).
      if (e instanceof ErrorApi && e.estado === 404) return null;
      throw e;
    }
  }

  // El servidor toma al usuario del token; el parámetro usuarioId se ignora aquí.
  crear(_usuarioId: string, datos: DatosReserva): Promise<Reserva> {
    return peticion<Reserva>("POST", "/reservas/", aCuerpo(datos));
  }

  actualizar(id: string, datos: DatosReserva): Promise<Reserva> {
    return peticion<Reserva>("PUT", `/reservas/${id}/`, {
      ...aCuerpo(datos),
      estado: datos.estado,
      fechaEntregaEstimada: datos.fechaEntregaEstimada,
    });
  }

  async actualizarComprobante(id: string, ruta: string): Promise<void> {
    await peticion<Reserva>("PATCH", `/reservas/${id}/comprobante/`, { ruta });
  }

  async eliminar(id: string): Promise<void> {
    await peticion<void>("DELETE", `/reservas/${id}/`);
  }
}
