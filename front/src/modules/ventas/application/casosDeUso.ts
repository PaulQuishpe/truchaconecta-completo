/** CASOS DE USO de las ventas de alevines: validan con las reglas del dominio y delegan al repositorio. */
import type { FiltrosVentas, FotoParaSubir, Venta } from "../domain/entities/Venta";
import type { VentaRepository } from "../domain/ports/VentaRepository";
import { aNuevaVenta, validarVenta, type DatosVenta, type ErroresVenta } from "../domain/rules/validarVenta";

export type ResultadoVenta = { ok: true; venta: Venta } | { ok: false; errores: ErroresVenta };

export class BuscarVentas {
  constructor(private readonly repo: VentaRepository) {}
  ejecutar(filtros: FiltrosVentas = {}) {
    return this.repo.buscar({ ...filtros, texto: filtros.texto?.trim() || undefined });
  }
}

export class ObtenerVenta {
  constructor(private readonly repo: VentaRepository) {}
  ejecutar(id: string) {
    return this.repo.obtener(id);
  }
}

export class PublicarVenta {
  constructor(private readonly repo: VentaRepository) {}
  async ejecutar(datos: DatosVenta): Promise<ResultadoVenta> {
    const errores = validarVenta(datos);
    if (Object.keys(errores).length) return { ok: false, errores };
    return { ok: true, venta: await this.repo.publicar(aNuevaVenta(datos)) };
  }
}

export class ActualizarVenta {
  constructor(private readonly repo: VentaRepository) {}
  async ejecutar(id: string, datos: DatosVenta): Promise<ResultadoVenta> {
    const errores = validarVenta(datos, true);
    if (Object.keys(errores).length) return { ok: false, errores };
    const { importacionId: _i, ...cambios } = aNuevaVenta(datos);
    return { ok: true, venta: await this.repo.actualizar(id, cambios) };
  }
}

export class CerrarVenta {
  constructor(private readonly repo: VentaRepository) {}
  ejecutar(id: string, abrir = false) {
    return this.repo.actualizar(id, { estado: abrir ? "abierta" : "cerrada" });
  }
}

export class EliminarVenta {
  constructor(private readonly repo: VentaRepository) {}
  ejecutar(id: string) {
    return this.repo.eliminar(id);
  }
}

export class SubirFotoVenta {
  constructor(private readonly repo: VentaRepository) {}
  ejecutar(id: string, foto: FotoParaSubir) {
    return this.repo.subirFoto(id, foto);
  }
}
