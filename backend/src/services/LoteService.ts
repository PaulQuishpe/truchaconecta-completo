import { ErrorHttp } from "../errors";
import type { AlmacenArchivos, RepositorioLotes } from "../interfaces/repositorios";
import type { EstadoLote, FiltrosLotes, Lote, NuevoLote } from "../tipos";
import { aNumero, detectarTipoImagen, esFechaISO, exigir, texto } from "../validaciones";

/** Semana 6: las listas se entregan por páginas de 20 (igual que en la guía). */
export const TAMANO_PAGINA = 20;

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
  // La columna es "integer" de PostgreSQL: su máximo es 2.147.483.647.
  exigir(cantidadTotal <= 2_000_000_000, "La cantidad no puede superar 2.000.000.000 ovas.");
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

/** Convierte los parámetros de la dirección (?search=&estado=) en filtros limpios. */
export function leerFiltros(consulta: Record<string, unknown>): FiltrosLotes {
  const textoBuscado = texto(consulta.search);
  const estado = texto(consulta.estado);
  return {
    texto: textoBuscado.length > 0 ? textoBuscado : null,
    estado: ESTADOS.includes(estado as EstadoLote) ? (estado as EstadoLote) : null,
  };
}

export class LoteService {
  // El repositorio y el almacén de archivos llegan desde fuera (inyección de dependencias, principio D).
  constructor(
    private readonly lotes: RepositorioLotes,
    private readonly archivos?: AlmacenArchivos,
    private readonly fotoMaxBytes = 2 * 1024 * 1024,
  ) {}

  listar(): Promise<Lote[]> {
    return this.lotes.todos();
  }

  /** Todos los lotes que cumplen los filtros (sin paginar). */
  async filtrar(filtros: FiltrosLotes): Promise<Lote[]> {
    return (await this.lotes.buscar(filtros, 10_000, 0)).lotes;
  }

  /** Semana 6: una página de resultados filtrados. "pagina" empieza en 1. */
  async buscar(filtros: FiltrosLotes, pagina: number): Promise<{ total: number; lotes: Lote[]; pagina: number }> {
    const numero = Number.isInteger(pagina) && pagina > 0 ? pagina : 1;
    const { total, lotes } = await this.lotes.buscar(filtros, TAMANO_PAGINA, (numero - 1) * TAMANO_PAGINA);
    if (numero > 1 && lotes.length === 0) throw new ErrorHttp(404, "Esa página no existe.");
    return { total, lotes, pagina: numero };
  }

  async obtener(id: string): Promise<Lote> {
    const lote = await this.lotes.porId(id);
    if (!lote) throw new ErrorHttp(404, "El lote no existe.");
    return lote;
  }

  async crear(body: Record<string, unknown>): Promise<Lote> {
    const datos = limpiar(body);
    await this.validarCodigoDisponible(datos.codigo);
    const id = await this.lotes.crear(datos);
    return this.obtener(id);
  }

  async actualizar(id: string, body: Record<string, unknown>): Promise<Lote> {
    const datos = limpiar(body);
    await this.validarCodigoDisponible(datos.codigo, id);
    exigir(await this.lotes.actualizar(id, datos), "El lote no existe.", 404);
    return this.obtener(id);
  }

  async eliminar(id: string): Promise<void> {
    const lote = await this.obtener(id);
    exigir(await this.lotes.eliminar(id), "El lote no existe.", 404);
    // Si el lote tenía foto, se borra del disco para no dejar archivos huérfanos.
    if (lote.foto && this.archivos) await this.archivos.borrar(lote.foto).catch(() => undefined);
  }

  /**
   * Semana 7: guarda la foto del lote. El servidor NO confía en la app: vuelve a revisar
   * el peso (máximo 2 MB) y el tipo REAL leyendo los primeros bytes (solo JPG o PNG).
   */
  async subirFoto(id: string, archivo: { buffer: Buffer; size: number } | undefined): Promise<Lote> {
    const lote = await this.obtener(id); // 1. Primero se comprueba que el lote exista (404).
    if (!this.archivos) throw new ErrorHttp(500, "El almacén de fotos no está configurado.");
    if (!archivo || archivo.size === 0) {
      throw new ErrorHttp(400, "Envía la imagen en el campo «foto».", { foto: "Envía la imagen en el campo «foto»." });
    }
    if (archivo.size > this.fotoMaxBytes) {
      throw new ErrorHttp(400, "La foto no puede superar 2 MB.", { foto: "La foto no puede superar 2 MB." });
    }
    const extension = detectarTipoImagen(archivo.buffer);
    if (!extension) {
      throw new ErrorHttp(400, "Solo se aceptan fotos JPG o PNG.", { foto: "Solo se aceptan fotos JPG o PNG." });
    }

    // 2. Se guarda la nueva, se actualiza la base y se borra la anterior.
    const ruta = await this.archivos.guardar("lotes", id, extension, archivo.buffer);
    await this.lotes.guardarFoto(id, ruta);
    if (lote.foto) await this.archivos.borrar(lote.foto).catch(() => undefined);
    return this.obtener(id);
  }

  /** Regla de negocio: el código del lote no se repite (sin distinguir mayúsculas). Responde 409. */
  private async validarCodigoDisponible(codigo: string, excluirId: string | null = null): Promise<void> {
    if (await this.lotes.existeCodigo(codigo, excluirId)) {
      const mensaje = "Ya existe un lote con ese código.";
      throw new ErrorHttp(409, mensaje, { codigo: mensaje });
    }
  }
}
