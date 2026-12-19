import { ErrorApi, peticion } from "@/core/api/clienteApi";

import type { DatosConfirmacion, EstadoReserva, FilaEntrega, ImagenComprobante, Reserva } from "../domain/entities/Reserva";
import type { ComprobanteStorage, ReservaRepository } from "../domain/ports/ReservaRepository";

export class ReservaRepositoryApi implements ReservaRepository, ComprobanteStorage {
  listar(ventaId?: string): Promise<Reserva[]> {
    return peticion<Reserva[]>("GET", ventaId ? `/reservas/?venta=${ventaId}` : "/reservas/");
  }

  async obtener(id: string): Promise<Reserva | null> {
    try {
      return await peticion<Reserva>("GET", `/reservas/${id}/`);
    } catch (e) {
      if (e instanceof ErrorApi && (e.estado === 404 || e.estado === 400)) return null;
      throw e;
    }
  }

  crear(ventaId: string, cantidad: number): Promise<Reserva> {
    return peticion<Reserva>("POST", "/reservas/", { loteId: ventaId, cantidad });
  }

  modificar(id: string, cambios: { cantidad?: number; estado?: EstadoReserva }): Promise<Reserva> {
    return peticion<Reserva>("PATCH", `/reservas/${id}/`, cambios);
  }

  confirmar(id: string, datos: DatosConfirmacion): Promise<Reserva> {
    return peticion<Reserva>("POST", `/reservas/${id}/confirmar/`, datos);
  }

  registrarPago(id: string, monto: number): Promise<Reserva> {
    return peticion<Reserva>("POST", `/reservas/${id}/pagos/`, { monto: monto.toFixed(2) });
  }

  ordenEntrega(ventaId: string): Promise<{ cantidadTotal: number; filas: FilaEntrega[] }> {
    return peticion("GET", `/reservas/entregas/${ventaId}/`);
  }

  async subir(reservaId: string, imagen: ImagenComprobante): Promise<string> {
    const r = await peticion<{ ruta: string }>("POST", "/comprobantes/", { reservaId, base64: imagen.base64, tipo: imagen.tipo }, { archivos: true });
    return r.ruta;
  }

  vincular(reservaId: string, ruta: string): Promise<Reserva> {
    return peticion<Reserva>("PATCH", `/reservas/${reservaId}/comprobante/`, { ruta });
  }

  async urlTemporal(ruta: string): Promise<string> {
    return (await peticion<{ url: string }>("GET", `/comprobantes/url/?ruta=${encodeURIComponent(ruta)}`)).url;
  }
}
