import { peticion } from "@/core/api/clienteApi";

import type { Criadero, FiltrosHistorial, HistorialCompras, HistorialRepository, HistorialVentas } from "../domain/Historial";

export class HistorialRepositoryApi implements HistorialRepository {
  compras(anio: number): Promise<HistorialCompras> {
    return peticion<HistorialCompras>("GET", `/historial/compras/?anio=${anio}`);
  }

  ventas(f: FiltrosHistorial): Promise<HistorialVentas> {
    const p = new URLSearchParams();
    if (f.desde) p.set("desde", f.desde);
    if (f.hasta) p.set("hasta", f.hasta);
    if (f.criaderoId) p.set("criadero", String(f.criaderoId));
    return peticion<HistorialVentas>("GET", `/historial/ventas/?${p.toString()}`);
  }

  criaderos(): Promise<Criadero[]> {
    return peticion<Criadero[]>("GET", "/historial/criaderos/");
  }
}
