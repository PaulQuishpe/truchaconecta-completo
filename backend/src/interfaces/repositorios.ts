/**
 * CONTRATOS DE ACCESO A DATOS (semana 6)
 *
 * Los servicios dependen de estas interfaces y NO de las clases concretas que usan PostgreSQL:
 *  - D (Inversión de dependencias): la regla de negocio no conoce "pg" ni SQL.
 *  - I (Segregación de interfaces): lectura, escritura y fotos van en contratos pequeños.
 *  - L (Sustitución de Liskov): las pruebas usan repositorios en memoria que cumplen el mismo
 *    contrato, y el servicio funciona igual sin base de datos.
 *  - O (Abierto/Cerrado): para cambiar de base se escribe otro repositorio; el servicio no cambia.
 *
 * El parámetro opcional "c" permite ejecutar la operación dentro de una transacción.
 */
import type { Consulta } from "../repositories/consulta";
import type { EstadoReserva, FiltrosLotes, Lote, MetodoPago, NuevoLote, Reserva, Rol } from "../tipos";

// ---------------------------------------------------------------------------
// Lotes
// ---------------------------------------------------------------------------

export interface LectorLotes {
  todos(c?: Consulta): Promise<Lote[]>;
  porId(id: string, c?: Consulta): Promise<Lote | null>;
  /** Búsqueda por texto (código o producto) y estado, con límite y desplazamiento para paginar. */
  buscar(filtros: FiltrosLotes, limite: number, desplazamiento: number): Promise<{ total: number; lotes: Lote[] }>;
  /** true si ya hay OTRO lote con ese código (sin distinguir mayúsculas). */
  existeCodigo(codigo: string, excluirId?: string | null): Promise<boolean>;
  /** Lo que queda disponible, sin contar una reserva (cuando se está editando esa misma). */
  disponible(id: string, excluirReservaId: string | null, c?: Consulta): Promise<number>;
}

export interface EscritorLotes {
  crear(l: NuevoLote, c?: Consulta): Promise<string>;
  actualizar(id: string, l: NuevoLote, c?: Consulta): Promise<boolean>;
  eliminar(id: string, c?: Consulta): Promise<boolean>;
  /** Bloquea la fila hasta terminar la transacción: evita sobre-reservas simultáneas. */
  bloquear(id: string, c: Consulta): Promise<{ id: string; precioUnitario: number } | null>;
}

export interface GestorFotosLote {
  /** Guarda en la base la ruta relativa de la foto (o null para quitarla). */
  guardarFoto(id: string, ruta: string | null): Promise<boolean>;
}

/** Contrato completo que necesitan los servicios de lotes y reservas. */
export interface RepositorioLotes extends LectorLotes, EscritorLotes, GestorFotosLote {}

// ---------------------------------------------------------------------------
// Reservas
// ---------------------------------------------------------------------------

export interface DatosGuardarReserva {
  cantidad: number;
  total: number;
  metodoPago: MetodoPago;
  requiereFactura: boolean;
  facturaNombre: string | null;
  facturaIdentificacion: string | null;
  facturaEmail: string | null;
  ubicacionEntrega: string;
  latitud: number | null;
  longitud: number | null;
}

export interface RepositorioReservas {
  todas(c?: Consulta): Promise<Reserva[]>;
  porUsuario(usuarioId: string, c?: Consulta): Promise<Reserva[]>;
  porId(id: string, c?: Consulta): Promise<Reserva | null>;
  crear(d: DatosGuardarReserva & { usuarioId: string; loteId: string }, c?: Consulta): Promise<string>;
  actualizar(
    id: string,
    d: DatosGuardarReserva & { estado: EstadoReserva; fechaEntregaEstimada: string | null },
    c?: Consulta,
  ): Promise<boolean>;
  actualizarComprobante(id: string, ruta: string, c?: Consulta): Promise<boolean>;
  eliminar(id: string, c?: Consulta): Promise<boolean>;
}

// ---------------------------------------------------------------------------
// Usuarios y sesiones
// ---------------------------------------------------------------------------

export interface UsuarioFila {
  id: string;
  nombre: string;
  email: string;
  telefono: string | null;
  negocio: string | null;
  rol: Rol;
  password_hash: string;
}

export interface RepositorioUsuarios {
  buscarPorEmail(email: string, c?: Consulta): Promise<UsuarioFila | null>;
  buscarPorId(id: string, c?: Consulta): Promise<UsuarioFila | null>;
  cambiarRol(id: string, rol: Rol, c?: Consulta): Promise<void>;
  crear(
    d: { nombre: string; email: string; passwordHash: string; telefono: string; negocio: string; rol: Rol },
    c?: Consulta,
  ): Promise<UsuarioFila>;
}

/**
 * Semana 6: registro de los "refresh" vigentes. Permite la ROTACIÓN: cada refresh se usa
 * UNA sola vez (consumir lo borra) y al renovarse se entrega uno nuevo.
 */
export interface RepositorioSesiones {
  guardar(jti: string, usuarioId: string, expiraEn: Date): Promise<void>;
  /** Borra el refresh y devuelve su dueño; null si no existía, ya se usó o venció. */
  consumir(jti: string): Promise<string | null>;
  /** Cierra todas las sesiones del usuario (por ejemplo, al detectar un refresh reutilizado). */
  borrarDeUsuario(usuarioId: string): Promise<void>;
}

// ---------------------------------------------------------------------------
// Archivos (fotos de lotes)
// ---------------------------------------------------------------------------

export interface AlmacenArchivos {
  /** Guarda los bytes y devuelve la ruta relativa (por ejemplo "lotes/<id>-a1b2c3d4.jpg"). */
  guardar(carpeta: string, nombreBase: string, extension: string, contenido: Buffer): Promise<string>;
  borrar(ruta: string): Promise<void>;
}
