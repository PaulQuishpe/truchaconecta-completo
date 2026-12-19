/** Semana 6 y 7: consulta de búsqueda, caso de uso de búsqueda y validación previa de la foto. */
import { BuscarLotes } from "../application/usecases/BuscarLotes";
import { SubirFotoLote } from "../application/usecases/SubirFotoLote";
import type { FiltrosLotes, Lote } from "../domain/entities/Lote";
import { armarConsulta } from "../infrastructure/consultaLotes";

describe("armarConsulta", () => {
  it("sin filtros pide la página 1", () => {
    expect(armarConsulta()).toBe("?page=1");
  });
  it("combina búsqueda, estado y página (y codifica los espacios)", () => {
    expect(armarConsulta({ texto: " ova arcoíris ", estado: "en_transito", pagina: 2 })).toBe("?search=ova+arco%C3%ADris&estado=en_transito&page=2");
  });
});

describe("BuscarLotes", () => {
  it("limpia el texto y usa la página 1 por defecto", async () => {
    const recibidos: FiltrosLotes[] = [];
    const caso = new BuscarLotes({ buscar: async (f) => (recibidos.push(f), { count: 0, next: null, previous: null, results: [] }) });
    await caso.ejecutar({ texto: "  LOTE  " });
    expect(recibidos[0]).toEqual({ texto: "LOTE", estado: null, pagina: 1 });
  });
});

describe("SubirFotoLote", () => {
  it("no envía un GIF al servidor", async () => {
    const subirFoto = jest.fn(async () => ({}) as Lote);
    await expect(new SubirFotoLote({ subirFoto }).ejecutar("1", { uri: "file://a.gif", nombre: "a.gif", tipo: "image/gif" })).rejects.toThrow(/JPG o PNG/);
    expect(subirFoto).not.toHaveBeenCalled();
  });
});
