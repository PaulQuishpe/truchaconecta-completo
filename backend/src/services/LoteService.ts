import { ErrorHttp } from "../errors";
import type { LoteRepository } from "../repositories/LoteRepository";
import type { EstadoLote, Lote, NuevoLote } from "../tipos";
import { aNumero, esFechaISO, exigir, texto } from "../validaciones";

const ESTADOS: EstadoLote[] = ["planificado", "en_transito", "recibido", "distribuido"];

function limpiar(b: Record<string, unknown>): NuevoLote {
  const codigo = texto(b.codigo).toUpperCase();
  const cantidadTotal = aNumero(b.cantidadTotal);
  const precioUnitario = aNumero(b.precioUnitario);
  const fechaImportacion = texto(b.fechaImportacion);
  const fechaLlegadaEstimada = texto(b.fechaLlegadaEstimada);

  exigir(codigo.length >= 3, "El código debe tener al menos 3 caracteres.");
  exigir(texto(b.producto).length > 0, "Escribe el producto.");
  exigir(texto(b.origen).length > 0, "Escribe el origen del lote.");
  exigir(typeof cantidadTotal === "number" && Number.isInteger(cantidadTotal) && cantidadTotal > 0, "La cantidad debe ser un entero mayor que 0.");
  exigir(typeof precioUnitario === "number" && precioUnitario > 0, "El precio debe ser un número mayor que 0.");
  exigir(esFechaISO(fechaImportacion), "La fecha de importación debe tener el formato AAAA-MM-DD.");
  exigir(esFechaISO(fechaLlegadaEstimada), "La llegada estimada debe tener el formato AAAA-MM-DD.");
  exigir(fechaLlegadaEstimada >= fechaImportacion, "La llegada estimada no puede ser antes de la importación.");
  exigir(ESTADOS.includes(b.estado as EstadoLote), "Elige un estado válido.");

  return {
    codigo,
    producto: texto(b.producto),
    origen: texto(b.origen),
    cantidadTotal,
    precioUnitario,
    fechaImportacion,
    fechaLlegadaEstimada,
    estado: b.estado as EstadoLote,
    docSanitaria: texto(b.docSanitaria),
  };
}

export class LoteService {
  constructor(private readonly lotes: LoteRepository) {}

  listar(): Promise<Lote[]> {
    return this.lotes.todos();
  }

  async obtener(id: string): Promise<Lote> {
    const lote = await this.lotes.porId(id);
    if (!lote) throw new ErrorHttp(404, "El lote no existe.");
    return lote;
  }

  async crear(body: Record<string, unknown>): Promise<Lote> {
    const id = await this.lotes.crear(limpiar(body));
    return this.obtener(id);
  }

  async actualizar(id: string, body: Record<string, unknown>): Promise<Lote> {
    const datos = limpiar(body);
    exigir(await this.lotes.actualizar(id, datos), "El lote no existe.", 404);
    return this.obtener(id);
  }

  async eliminar(id: string): Promise<void> {
    exigir(await this.lotes.eliminar(id), "El lote no existe.", 404);
  }
}
