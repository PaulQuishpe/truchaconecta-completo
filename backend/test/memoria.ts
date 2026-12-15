/**
 * REPOSITORIOS EN MEMORIA (principio L de SOLID)
 * Cumplen los mismos contratos que los repositorios de PostgreSQL, pero guardan en arreglos.
 * El servicio no nota la diferencia: así se prueban las reglas de negocio sin base de datos.
 */
import { randomUUID } from "crypto";

import type { Dependencias } from "../src/composicion";
import type {
  AlmacenArchivos,
  DatosGuardarReserva,
  RepositorioLotes,
  RepositorioReservas,
  RepositorioSesiones,
  RepositorioUsuarios,
  UsuarioFila,
} from "../src/interfaces/repositorios";
import type { Transaccion } from "../src/repositories/consulta";
import { ComprobanteService } from "../src/services/ComprobanteService";
import type { EstadoReserva, FiltrosLotes, Lote, NuevoLote, Reserva, Rol } from "../src/tipos";

export class UsuariosMemoria implements RepositorioUsuarios {
  filas: UsuarioFila[] = [];
  async buscarPorEmail(email: string) {
    return this.filas.find((u) => u.email === email) ?? null;
  }
  async buscarPorId(id: string) {
    return this.filas.find((u) => u.id === id) ?? null;
  }
  async cambiarRol(id: string, rol: Rol) {
    const u = this.filas.find((f) => f.id === id);
    if (u) u.rol = rol;
  }
  async crear(d: { nombre: string; email: string; passwordHash: string; telefono: string; negocio: string; rol: Rol }) {
    const fila: UsuarioFila = { id: randomUUID(), nombre: d.nombre, email: d.email, telefono: d.telefono, negocio: d.negocio, rol: d.rol, password_hash: d.passwordHash };
    this.filas.push(fila);
    return fila;
  }
}

export class SesionesMemoria implements RepositorioSesiones {
  vigentes = new Map<string, { usuarioId: string; expira: Date }>();
  async guardar(jti: string, usuarioId: string, expiraEn: Date) {
    this.vigentes.set(jti, { usuarioId, expira: expiraEn });
  }
  async consumir(jti: string) {
    const s = this.vigentes.get(jti);
    this.vigentes.delete(jti);
    return s && s.expira > new Date() ? s.usuarioId : null;
  }
  async borrarDeUsuario(usuarioId: string) {
    for (const [jti, s] of this.vigentes) if (s.usuarioId === usuarioId) this.vigentes.delete(jti);
  }
}

type LoteGuardado = NuevoLote & { id: string; foto: string | null };
type ReservaGuardada = DatosGuardarReserva & {
  id: string;
  usuarioId: string;
  loteId: string;
  estado: EstadoReserva;
  fechaEntregaEstimada: string | null;
  comprobantePath: string | null;
};

export class LotesMemoria implements RepositorioLotes {
  filas: LoteGuardado[] = [];
  reservas: ReservaGuardada[] = [];

  private aLote(f: LoteGuardado): Lote {
    const reservado = this.reservas
      .filter((r) => r.loteId === f.id && r.estado !== "cancelada")
      .reduce((s, r) => s + r.cantidad, 0);
    return { ...f, disponible: f.cantidadTotal - reservado };
  }
  async todos() {
    return this.filas.map((f) => this.aLote(f));
  }
  async porId(id: string) {
    const f = this.filas.find((l) => l.id === id);
    return f ? this.aLote(f) : null;
  }
  async buscar(filtros: FiltrosLotes, limite: number, desplazamiento: number) {
    const t = (filtros.texto ?? "").toLowerCase();
    const todos = this.filas
      .filter((l) => !t || l.codigo.toLowerCase().includes(t) || l.producto.toLowerCase().includes(t))
      .filter((l) => !filtros.estado || l.estado === filtros.estado)
      .sort((a, b) => a.fechaLlegadaEstimada.localeCompare(b.fechaLlegadaEstimada) || a.codigo.localeCompare(b.codigo));
    return { total: todos.length, lotes: todos.slice(desplazamiento, desplazamiento + limite).map((f) => this.aLote(f)) };
  }
  async existeCodigo(codigo: string, excluirId: string | null = null) {
    return this.filas.some((l) => l.codigo.toUpperCase() === codigo.toUpperCase() && l.id !== excluirId);
  }
  async disponible(id: string, excluirReservaId: string | null) {
    const f = this.filas.find((l) => l.id === id);
    if (!f) return 0;
    const reservado = this.reservas
      .filter((r) => r.loteId === id && r.estado !== "cancelada" && r.id !== excluirReservaId)
      .reduce((s, r) => s + r.cantidad, 0);
    return f.cantidadTotal - reservado;
  }
  async crear(l: NuevoLote) {
    const id = randomUUID();
    this.filas.push({ ...l, id, foto: null });
    return id;
  }
  async actualizar(id: string, l: NuevoLote) {
    const i = this.filas.findIndex((f) => f.id === id);
    if (i < 0) return false;
    this.filas[i] = { ...this.filas[i], ...l };
    return true;
  }
  async eliminar(id: string) {
    const antes = this.filas.length;
    this.filas = this.filas.filter((f) => f.id !== id);
    return this.filas.length < antes;
  }
  async bloquear(id: string) {
    const f = this.filas.find((l) => l.id === id);
    return f ? { id: f.id, precioUnitario: f.precioUnitario } : null;
  }
  async guardarFoto(id: string, ruta: string | null) {
    const f = this.filas.find((l) => l.id === id);
    if (!f) return false;
    f.foto = ruta;
    return true;
  }
}

export class ReservasMemoria implements RepositorioReservas {
  constructor(
    private readonly lotes: LotesMemoria,
    private readonly usuarios: UsuariosMemoria,
  ) {}

  private aReserva(r: ReservaGuardada): Reserva {
    const lote = this.lotes.filas.find((l) => l.id === r.loteId)!;
    const usuario = this.usuarios.filas.find((u) => u.id === r.usuarioId)!;
    return {
      ...r,
      facturaNombre: r.facturaNombre ?? "",
      facturaIdentificacion: r.facturaIdentificacion ?? "",
      facturaEmail: r.facturaEmail ?? "",
      loteCodigo: lote.codigo,
      producto: lote.producto,
      usuarioNombre: usuario.nombre,
      negocio: usuario.negocio ?? "",
    };
  }
  async todas() {
    return this.lotes.reservas.map((r) => this.aReserva(r));
  }
  async porUsuario(usuarioId: string) {
    return this.lotes.reservas.filter((r) => r.usuarioId === usuarioId).map((r) => this.aReserva(r));
  }
  async porId(id: string) {
    const r = this.lotes.reservas.find((x) => x.id === id);
    return r ? this.aReserva(r) : null;
  }
  async crear(d: DatosGuardarReserva & { usuarioId: string; loteId: string }) {
    const id = randomUUID();
    this.lotes.reservas.push({ ...d, id, estado: "pendiente", fechaEntregaEstimada: null, comprobantePath: null });
    return id;
  }
  async actualizar(id: string, d: DatosGuardarReserva & { estado: EstadoReserva; fechaEntregaEstimada: string | null }) {
    const r = this.lotes.reservas.find((x) => x.id === id);
    if (!r) return false;
    Object.assign(r, d);
    return true;
  }
  async actualizarComprobante(id: string, ruta: string) {
    const r = this.lotes.reservas.find((x) => x.id === id);
    if (!r) return false;
    r.comprobantePath = ruta;
    return true;
  }
  async eliminar(id: string) {
    const antes = this.lotes.reservas.length;
    this.lotes.reservas = this.lotes.reservas.filter((r) => r.id !== id);
    return this.lotes.reservas.length < antes;
  }
}

export class ArchivosMemoria implements AlmacenArchivos {
  archivos = new Map<string, Buffer>();
  async guardar(carpeta: string, nombreBase: string, extension: string, contenido: Buffer) {
    const ruta = `${carpeta}/${nombreBase}-${this.archivos.size}.${extension}`;
    this.archivos.set(ruta, contenido);
    return ruta;
  }
  async borrar(ruta: string) {
    this.archivos.delete(ruta);
  }
}

/** En memoria no hay transacciones reales: se ejecuta el trabajo directamente. */
export const transaccionMemoria: Transaccion = async (trabajo) =>
  trabajo({ query: async () => ({ rows: [], rowCount: 0 }) });

export function dependenciasMemoria() {
  const usuarios = new UsuariosMemoria();
  const lotes = new LotesMemoria();
  const deps: Dependencias & { usuarios: UsuariosMemoria; lotes: LotesMemoria; archivos: ArchivosMemoria; sesiones: SesionesMemoria } = {
    usuarios,
    sesiones: new SesionesMemoria(),
    lotes,
    reservas: new ReservasMemoria(lotes, usuarios),
    comprobantes: new ComprobanteService(),
    archivos: new ArchivosMemoria(),
    transaccion: transaccionMemoria,
  };
  return deps;
}

export const LOTE_VALIDO = {
  codigo: "LOTE-ESP-001",
  producto: "Ova embrionada de trucha arcoíris",
  origen: "España",
  cantidadTotal: 200000,
  precioUnitario: 0.045,
  fechaImportacion: "2026-12-01",
  fechaLlegadaEstimada: "2026-12-15",
  estado: "planificado",
  docSanitaria: "",
};

export const RESERVA_VALIDA = {
  cantidad: 5000,
  metodoPago: "efectivo",
  ubicacionEntrega: "Papallacta, vía a Baeza km 3, criadero El Río",
  latitud: -0.3786,
  longitud: -78.1427,
};

/** Bytes mínimos que empiezan como un PNG o un JPG real (los "números mágicos"). */
export const BYTES_PNG = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(64, 1)]);
export const BYTES_JPG = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(64, 2)]);
export const BYTES_GIF = Buffer.concat([Buffer.from("GIF89a"), Buffer.alloc(64, 3)]);
