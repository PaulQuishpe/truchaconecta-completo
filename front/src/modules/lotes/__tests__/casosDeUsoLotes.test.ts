import { ActualizarLote } from "../application/usecases/ActualizarLote";
import { CrearLote } from "../application/usecases/CrearLote";
import { ObtenerLotes } from "../application/usecases/ObtenerLotes";
import type { Lote, NuevoLote } from "../domain/entities/Lote";
import type { LoteRepository } from "../domain/ports/LoteRepository";
import type { DatosLote } from "../domain/rules/validarLote";

// Repositorio falso: guarda en un arreglo, sin Supabase ni internet.
class RepositorioEnMemoria implements LoteRepository {
  lotes: Lote[] = [];
  private contador = 0;

  async obtenerTodos() {
    return this.lotes;
  }
  async obtenerPorId(id: string) {
    return this.lotes.find((l) => l.id === id) ?? null;
  }
  async crear(nuevo: NuevoLote) {
    const lote: Lote = { id: String(++this.contador), disponible: nuevo.cantidadTotal, ...nuevo };
    this.lotes.push(lote);
    return lote;
  }
  async actualizar(id: string, nuevo: NuevoLote) {
    const actual = this.lotes.find((l) => l.id === id)!;
    const lote: Lote = { ...actual, ...nuevo };
    this.lotes = this.lotes.map((l) => (l.id === id ? lote : l));
    return lote;
  }
  async eliminar(id: string) {
    this.lotes = this.lotes.filter((l) => l.id !== id);
  }
}

const datosValidos: DatosLote = {
  codigo: "lote-esp-001",
  producto: "Ova embrionada de trucha arcoíris",
  origen: "España",
  cantidadTotal: "200000",
  precioUnitario: "0,045",
  fechaImportacion: "2026-12-01",
  fechaLlegadaEstimada: "2026-12-15",
  estado: "planificado",
  docSanitaria: "",
};

describe("CrearLote", () => {
  it("guarda un lote válido convirtiendo los textos en números", async () => {
    const repo = new RepositorioEnMemoria();
    const resultado = await new CrearLote(repo).ejecutar(datosValidos);
    expect(resultado.ok).toBe(true);
    expect(repo.lotes[0].codigo).toBe("LOTE-ESP-001");
    expect(repo.lotes[0].cantidadTotal).toBe(200000);
    expect(repo.lotes[0].precioUnitario).toBe(0.045);
  });

  it("rechaza una llegada anterior a la importación", async () => {
    const repo = new RepositorioEnMemoria();
    const resultado = await new CrearLote(repo).ejecutar({
      ...datosValidos,
      fechaImportacion: "2026-12-20",
      fechaLlegadaEstimada: "2026-12-10",
    });
    expect(resultado.ok).toBe(false);
    if (!resultado.ok) expect(Object.keys(resultado.errores)).toEqual(["fechaLlegadaEstimada"]);
    expect(repo.lotes).toHaveLength(0);
  });

  it("rechaza fechas que no existen y cantidades inválidas", async () => {
    const repo = new RepositorioEnMemoria();
    const resultado = await new CrearLote(repo).ejecutar({
      ...datosValidos,
      fechaImportacion: "2026-02-31",
      cantidadTotal: "0",
    });
    expect(resultado.ok).toBe(false);
    if (!resultado.ok) expect(Object.keys(resultado.errores).sort()).toEqual(["cantidadTotal", "fechaImportacion"]);
  });
});

describe("ObtenerLotes y ActualizarLote", () => {
  it("ordena por fecha de llegada estimada", async () => {
    const repo = new RepositorioEnMemoria();
    const crear = new CrearLote(repo);
    await crear.ejecutar({ ...datosValidos, codigo: "LOTE-B", fechaLlegadaEstimada: "2027-01-10" });
    await crear.ejecutar({ ...datosValidos, codigo: "LOTE-A", fechaLlegadaEstimada: "2026-12-15" });
    const lotes = await new ObtenerLotes(repo).ejecutar();
    expect(lotes.map((l) => l.codigo)).toEqual(["LOTE-A", "LOTE-B"]);
  });

  it("actualiza un lote y conserva su id", async () => {
    const repo = new RepositorioEnMemoria();
    const creado = await new CrearLote(repo).ejecutar(datosValidos);
    if (!creado.ok) throw new Error("No se pudo crear");
    const resultado = await new ActualizarLote(repo).ejecutar(creado.lote.id, {
      ...datosValidos,
      estado: "en_transito",
    });
    expect(resultado.ok).toBe(true);
    expect(repo.lotes[0].id).toBe(creado.lote.id);
    expect(repo.lotes[0].estado).toBe("en_transito");
  });
});
