import { PublicarVenta } from "../application/casosDeUso";
import type { NuevaVenta, Venta } from "../domain/entities/Venta";
import type { VentaRepository } from "../domain/ports/VentaRepository";
import { ilustracionDeVenta } from "../domain/rules/ilustracion";
import { aNuevaVenta, porcentajeReservado, validarVenta, VENTA_VACIA, type DatosVenta } from "../domain/rules/validarVenta";
import { consultaVentas } from "../infrastructure/VentaRepositoryApi";

const DATOS: DatosVenta = {
  ...VENTA_VACIA, importacionId: "imp-1", talla: "3-5 cm", cantidadTotal: "50.000", cantidadMinima: "1000",
  precioUnitario: "0,15", fechaEntrega: "2027-02-01", puntoRetiro: " Bodega ",
};

class RepoFalso implements VentaRepository {
  publicadas: NuevaVenta[] = [];
  async buscar() { return []; }
  async obtener() { return null; }
  async publicar(v: NuevaVenta) {
    this.publicadas.push(v);
    return { id: "v1", codigo: "ALV-2027-001", ...v } as unknown as Venta;
  }
  async actualizar() { return {} as Venta; }
  async eliminar() {}
  async subirFoto() { return {} as Venta; }
}

describe("reglas de una venta de alevines", () => {
  it("acepta datos correctos y los convierte a números", () => {
    expect(validarVenta(DATOS)).toEqual({});
    expect(aNuevaVenta(DATOS)).toMatchObject({ cantidadTotal: 50000, precioUnitario: 0.15, puntoRetiro: "Bodega", importacionId: "imp-1" });
  });
  it("exige importación, talla y un mínimo no mayor que la cantidad", () => {
    const e = validarVenta({ ...DATOS, importacionId: "", talla: " ", cantidadMinima: "60000" });
    expect(Object.keys(e).sort()).toEqual(["cantidadMinima", "importacionId", "talla"]);
    expect(validarVenta({ ...DATOS, importacionId: "" }, true)).toEqual({}); // al editar no se cambia la importación
  });
  it("fecha y precio inválidos", () => {
    const e = validarVenta({ ...DATOS, fechaEntrega: "2027-02-30", precioUnitario: "gratis" });
    expect(e.fechaEntrega).toBeDefined();
    expect(e.precioUnitario).toBeDefined();
  });
  it("con errores NO llama al servidor", async () => {
    const repo = new RepoFalso();
    const r = await new PublicarVenta(repo).ejecutar({ ...DATOS, talla: "" });
    expect(r.ok).toBe(false);
    expect(repo.publicadas).toHaveLength(0);
    expect((await new PublicarVenta(repo).ejecutar(DATOS)).ok).toBe(true);
  });
  it("utilidades: consulta, barra e ilustración", () => {
    expect(consultaVentas({ texto: "3-5", estado: "abierta" })).toBe("?search=3-5&estado=abierta");
    expect(consultaVentas({})).toBe("");
    expect(porcentajeReservado({ reservado: 22000, cantidadTotal: 50000 })).toBe(44);
    expect(ilustracionDeVenta("Alevín con saco vitelino", "")).toBe("alevinesSaco");
    expect(ilustracionDeVenta("Alevín", "3-5 cm")).toBe("alevines");
  });
});
