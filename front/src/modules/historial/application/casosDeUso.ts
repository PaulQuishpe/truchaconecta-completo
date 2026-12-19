import { esFechaISO } from "@/shared/dominio/validaciones";

import type { FiltrosHistorial, HistorialRepository } from "../domain/Historial";

export class ObtenerHistorialCompras {
  constructor(private readonly repo: HistorialRepository) {}
  ejecutar(anio: number = new Date().getFullYear()) {
    return this.repo.compras(anio);
  }
}

export class ObtenerHistorialVentas {
  constructor(private readonly repo: HistorialRepository) {}
  ejecutar(filtros: FiltrosHistorial) {
    if (filtros.desde && !esFechaISO(filtros.desde)) throw new Error("La fecha inicial debe tener el formato AAAA-MM-DD.");
    if (filtros.hasta && !esFechaISO(filtros.hasta)) throw new Error("La fecha final debe tener el formato AAAA-MM-DD.");
    if (filtros.desde && filtros.hasta && filtros.hasta < filtros.desde) throw new Error("La fecha final no puede ser antes de la inicial.");
    return this.repo.ventas(filtros);
  }
}

export class ObtenerCriaderos {
  constructor(private readonly repo: HistorialRepository) {}
  ejecutar() {
    return this.repo.criaderos();
  }
}
