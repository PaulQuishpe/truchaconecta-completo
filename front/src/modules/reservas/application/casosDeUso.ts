/** CASOS DE USO de las reservas. */
import { leerEntero } from "@/shared/formatos";

import type { DatosConfirmacion, EstadoReserva, ImagenComprobante, Reserva } from "../domain/entities/Reserva";
import type { ComprobanteStorage, ReservaRepository } from "../domain/ports/ReservaRepository";
import { validarCantidad, validarConfirmacion, validarPago, type ErroresConfirmacion } from "../domain/rules/reglasReserva";

export type Resultado<E> = { ok: true; reserva: Reserva } | { ok: false; errores: E };

export class ObtenerReservas {
  constructor(private readonly repo: ReservaRepository) {}
  ejecutar(ventaId?: string) {
    return this.repo.listar(ventaId);
  }
}

export class ObtenerReserva {
  constructor(private readonly repo: ReservaRepository) {}
  ejecutar(id: string) {
    return this.repo.obtener(id);
  }
}

/** 1. Reservar: valida mínimo y disponible antes de llamar al servidor. */
export class Reservar {
  constructor(private readonly repo: ReservaRepository) {}
  async ejecutar(ventaId: string, cantidad: string, minimo: number, disponible: number): Promise<Resultado<{ cantidad?: string }>> {
    const error = validarCantidad(cantidad, minimo, disponible);
    if (error) return { ok: false, errores: { cantidad: error } };
    return { ok: true, reserva: await this.repo.crear(ventaId, leerEntero(cantidad)) };
  }
}

/** 2. Cambiar la cantidad mientras esté pendiente. */
export class CambiarCantidad {
  constructor(private readonly repo: ReservaRepository) {}
  async ejecutar(r: Reserva, cantidad: string, minimo: number, disponibleMasActual: number): Promise<Resultado<{ cantidad?: string }>> {
    const error = validarCantidad(cantidad, minimo, disponibleMasActual);
    if (error) return { ok: false, errores: { cantidad: error } };
    return { ok: true, reserva: await this.repo.modificar(r.id, { cantidad: leerEntero(cantidad) }) };
  }
}

export class CancelarReserva {
  constructor(private readonly repo: ReservaRepository) {}
  ejecutar(id: string) {
    return this.repo.modificar(id, { estado: "cancelada" });
  }
}

/** 3. Confirmar fecha, forma de entrega y forma de pago (con comprobante si hace falta). */
export class ConfirmarReserva {
  constructor(private readonly repo: ReservaRepository) {}
  async ejecutar(r: Reserva, datos: DatosConfirmacion, hoy: Date = new Date()): Promise<Resultado<ErroresConfirmacion>> {
    const errores = validarConfirmacion(datos, !!r.comprobantePath, hoy);
    if (Object.keys(errores).length) return { ok: false, errores };
    const enCriadero = datos.formaEntrega === "domicilio";
    return {
      ok: true,
      reserva: await this.repo.confirmar(r.id, {
        fechaEntrega: datos.fechaEntrega.trim(),
        formaEntrega: datos.formaEntrega,
        metodoPago: datos.metodoPago,
        ubicacionEntrega: enCriadero ? datos.ubicacionEntrega.trim() : "",
        latitud: enCriadero ? datos.latitud : null,
        longitud: enCriadero ? datos.longitud : null,
      }),
    };
  }
}

/** 5. (Administrador) Registrar un pago recibido. */
export class RegistrarPago {
  constructor(private readonly repo: ReservaRepository) {}
  async ejecutar(r: Reserva, monto: number): Promise<Resultado<{ monto?: string }>> {
    const error = validarPago(monto, r.saldo);
    if (error) return { ok: false, errores: { monto: error } };
    return { ok: true, reserva: await this.repo.registrarPago(r.id, monto) };
  }
}

/** (Administrador) En camino / entregada / cancelada. */
export class CambiarEstado {
  constructor(private readonly repo: ReservaRepository) {}
  ejecutar(id: string, estado: EstadoReserva) {
    return this.repo.modificar(id, { estado });
  }
}

export class OrdenDeEntrega {
  constructor(private readonly repo: ReservaRepository) {}
  ejecutar(ventaId: string) {
    return this.repo.ordenEntrega(ventaId);
  }
}

/** Sube el comprobante y lo vincula (dos pasos, el servidor valida que sea una imagen real). */
export class AdjuntarComprobante {
  constructor(private readonly storage: ComprobanteStorage) {}
  async ejecutar(reservaId: string, imagen: ImagenComprobante): Promise<Reserva> {
    const ruta = await this.storage.subir(reservaId, imagen);
    return this.storage.vincular(reservaId, ruta);
  }
}

export class VerComprobante {
  constructor(private readonly storage: ComprobanteStorage) {}
  ejecutar(ruta: string) {
    return this.storage.urlTemporal(ruta);
  }
}
