/**
 * SERVICIO DE UBICACIÓN
 * Responsabilidad ÚNICA (S): pedir permiso y entregar la posición, traduciendo cualquier
 * falla a un mensaje claro. No sabe qué librería lee el GPS: recibe un ProveedorUbicacion.
 */
import { ErrorPeriferico } from "../../domain/errores";
import type { ProveedorUbicacion, PuntoGps } from "../../domain/ports";

export class ServicioUbicacion {
  constructor(private readonly proveedor: ProveedorUbicacion) {}

  async obtenerPosicionActual(): Promise<PuntoGps> {
    const permiso = await this.proveedor.pedirPermiso();
    if (permiso === "bloqueado") {
      throw new ErrorPeriferico("El permiso de ubicación está bloqueado. Actívalo en los Ajustes del teléfono.", true);
    }
    if (permiso === "denegado") {
      throw new ErrorPeriferico("Necesitamos el permiso de ubicación para usar tu posición.");
    }
    try {
      const punto = await this.proveedor.leerPosicion();
      // Se redondea a 6 decimales (~10 cm): suficiente y más fácil de leer.
      return { latitud: Number(punto.latitud.toFixed(6)), longitud: Number(punto.longitud.toFixed(6)) };
    } catch {
      throw new ErrorPeriferico("No se pudo leer el GPS. Revisa que la ubicación esté encendida.");
    }
  }
}
