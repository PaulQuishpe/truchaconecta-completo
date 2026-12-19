import { RegistrarCelular } from "../application/casosDeUso";
import { agruparAvisos, type Aviso, type AvisoRepository } from "../domain/Aviso";

const aviso = (id: number, creadoEn: string): Aviso => ({ id, tipo: "nueva_venta", titulo: "t", cuerpo: "c", loteId: null, leido: false, creadoEn });

describe("avisos", () => {
  it("agrupa en Hoy, Esta semana y Antes", () => {
    const ahora = new Date(2027, 0, 20, 12);
    const grupos = agruparAvisos([aviso(1, new Date(2027, 0, 20, 8).toISOString()), aviso(2, new Date(2027, 0, 17).toISOString()), aviso(3, new Date(2026, 11, 1).toISOString())], ahora);
    expect(grupos.map((g) => [g.titulo, g.avisos.length])).toEqual([["Hoy", 1], ["Esta semana", 1], ["Antes", 1]]);
  });
  it("registrar el celular nunca rompe el inicio de sesión", async () => {
    const repo = { registrarCelular: jest.fn(), olvidarCelular: jest.fn() } as unknown as AvisoRepository;
    expect(await new RegistrarCelular(repo, { obtenerToken: async () => null }).ejecutar()).toBe(false);
    expect(await new RegistrarCelular(repo, { obtenerToken: async () => { throw new Error("sin permiso"); } }).ejecutar()).toBe(false);
    const caso = new RegistrarCelular(repo, { obtenerToken: async () => "ExponentPushToken[abc]" });
    expect(await caso.ejecutar()).toBe(true);
    await caso.olvidar();
    expect(repo.olvidarCelular).toHaveBeenCalledWith("ExponentPushToken[abc]");
  });
});
