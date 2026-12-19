import { ObtenerHistorialVentas } from "../application/casosDeUso";
import { ordenarVentas, rangoDelAnio, type HistorialRepository, type VentaHistorial } from "../domain/Historial";

describe("historial", () => {
  it("rango del año", () => {
    expect(rangoDelAnio(2026)).toEqual({ desde: "2026-01-01", hasta: "2026-12-31" });
  });
  it("las ventas con saldo pendiente van primero", () => {
    const v = (codigo: string, saldo: number, fecha: string) => ({ codigo, saldo, fechaEntrega: fecha }) as VentaHistorial;
    expect(ordenarVentas([v("A", 0, "2026-12-01"), v("B", 600, "2026-07-01"), v("C", 0, "2026-04-01")]).map((x) => x.codigo)).toEqual(["B", "A", "C"]);
  });
  it("rechaza un rango de fechas al revés sin llamar al servidor", () => {
    const repo = { ventas: jest.fn() } as unknown as HistorialRepository;
    expect(() => new ObtenerHistorialVentas(repo).ejecutar({ desde: "2026-12-01", hasta: "2026-01-01" })).toThrow("antes");
    expect(repo.ventas).not.toHaveBeenCalled();
  });
});
