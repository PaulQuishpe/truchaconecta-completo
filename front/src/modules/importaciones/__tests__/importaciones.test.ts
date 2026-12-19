import { RegistrarImportacion } from "../application/casosDeUso";
import type { ImportacionRepository } from "../domain/ports/ImportacionRepository";
import { aNuevaImportacion, IMPORTACION_VACIA, mortalidadEstimada, validarImportacion } from "../domain/rules/validarImportacion";

const DATOS = { ...IMPORTACION_VACIA, pais: "Dinamarca", proveedor: "AquaSearch", fechaLlegada: "2026-10-15", cantidadOvas: "150000", costo: "6.750,00" };

describe("importaciones", () => {
  it("valida y convierte (alevines obtenidos vacío = null)", () => {
    expect(validarImportacion(DATOS)).toEqual({});
    expect(aNuevaImportacion(DATOS)).toMatchObject({ cantidadOvas: 150000, costo: 6750, alevinesObtenidos: null });
  });
  it("los alevines obtenidos no superan las ovas", () => {
    expect(validarImportacion({ ...DATOS, alevinesObtenidos: "200000" }).alevinesObtenidos).toBeDefined();
  });
  it("mortalidad estimada mientras se escribe", () => {
    expect(mortalidadEstimada("150000", "125000")).toBe(16.7);
    expect(mortalidadEstimada("150000", "")).toBeNull();
  });
  it("con errores no llama al servidor", async () => {
    const repo = { registrar: jest.fn() } as unknown as ImportacionRepository;
    const r = await new RegistrarImportacion(repo).ejecutar({ ...DATOS, pais: "" });
    expect(r.ok).toBe(false);
    expect(repo.registrar).not.toHaveBeenCalled();
  });
});
