import { ErrorHttp } from "../errors";
import type { Transaccion } from "../repositories/consulta";
import type { DatosGuardarReserva, RepositorioLotes, RepositorioReservas } from "../interfaces/repositorios";
import type { EstadoReserva, MetodoPago, Reserva, Sesion } from "../tipos";
import { aNumero, esEmail, esFechaISO, exigir, leerCoordenadas, redondear, texto } from "../validaciones";
import type { ComprobanteService } from "./ComprobanteService";

const ESTADOS: EstadoReserva[] = ["pendiente", "confirmada", "entregada", "cancelada"];
const METODOS: MetodoPago[] = ["transferencia", "deposito", "efectivo"];

type DatosLimpios = Omit<DatosGuardarReserva, "total">;

function limpiar(b: Record<string, unknown>): DatosLimpios {
  const cantidad = aNumero(b.cantidad);
  exigir(typeof cantidad === "number" && Number.isInteger(cantidad) && cantidad > 0, "La cantidad debe ser un entero mayor que 0.");
  exigir(METODOS.includes(b.metodoPago as MetodoPago), "Elige un método de pago válido.");
  const ubicacionEntrega = texto(b.ubicacionEntrega);
  exigir(ubicacionEntrega.length >= 10, "Escribe la dirección de entrega con al menos 10 caracteres.");

  const requiereFactura = b.requiereFactura === true;
  const facturaNombre = texto(b.facturaNombre);
  const facturaIdentificacion = texto(b.facturaIdentificacion);
  const facturaEmail = texto(b.facturaEmail).toLowerCase();
  if (requiereFactura) {
    exigir(facturaNombre.length >= 3, "Escribe el nombre o razón social para la factura.");
    exigir(/^\d{10}(\d{3})?$/.test(facturaIdentificacion), "Escribe una cédula (10 dígitos) o un RUC (13 dígitos).");
    exigir(esEmail(facturaEmail), "Escribe un correo válido para enviar la factura.");
  }

  // Semana 7: punto GPS de entrega (opcional).
  const { latitud, longitud } = leerCoordenadas(b);

  return {
    cantidad,
    latitud,
    longitud,
    metodoPago: b.metodoPago as MetodoPago,
    requiereFactura,
    facturaNombre: requiereFactura ? facturaNombre : null,
    facturaIdentificacion: requiereFactura ? facturaIdentificacion : null,
    facturaEmail: requiereFactura ? facturaEmail : null,
    ubicacionEntrega,
  };
}

export class ReservaService {
  constructor(
    private readonly reservas: RepositorioReservas,
    private readonly lotes: RepositorioLotes,
    private readonly comprobantes: ComprobanteService,
    private readonly tx: Transaccion,
  ) {}

  listar(sesion: Sesion): Promise<Reserva[]> {
    return sesion.rol === "admin" ? this.reservas.todas() : this.reservas.porUsuario(sesion.id);
  }

  /**
   * Devuelve la reserva si existe y la persona tiene permiso para verla.
   * Semana 6 · PRIVACIDAD: la reserva de OTRO negociante responde 404 (no 403). Así no se
   * confirma que ese id existe (no se filtra información a quien prueba ids al azar).
   */
  async obtener(sesion: Sesion, id: string): Promise<Reserva> {
    const reserva = await this.reservas.porId(id);
    exigir(reserva && (sesion.rol === "admin" || reserva.usuarioId === sesion.id), "La reserva no existe.", 404);
    return reserva;
  }

  async crear(sesion: Sesion, body: Record<string, unknown>): Promise<Reserva> {
    const datos = limpiar(body);
    const loteId = texto(body.loteId);
    exigir(loteId.length > 0, "Falta el lote.");

    const id = await this.tx(async (c) => {
      const lote = await this.lotes.bloquear(loteId, c);
      exigir(lote, "El lote no existe.", 404);
      const disponible = await this.lotes.disponible(loteId, null, c);
      exigir(datos.cantidad <= disponible, "No hay ovas suficientes disponibles en el lote.");
      return this.reservas.crear(
        { usuarioId: sesion.id, loteId, ...datos, total: redondear(datos.cantidad * lote.precioUnitario) },
        c,
      );
    });
    return this.obtener(sesion, id);
  }

  async actualizar(sesion: Sesion, id: string, body: Record<string, unknown>): Promise<Reserva> {
    const actual = await this.obtener(sesion, id);
    const datos = limpiar(body);
    const esAdmin = sesion.rol === "admin";

    let estado: EstadoReserva;
    let fechaEntregaEstimada: string | null;
    if (esAdmin) {
      exigir(ESTADOS.includes(body.estado as EstadoReserva), "Elige un estado válido.");
      estado = body.estado as EstadoReserva;
      const fecha = texto(body.fechaEntregaEstimada);
      exigir(fecha === "" || esFechaISO(fecha), "La fecha de entrega debe tener el formato AAAA-MM-DD.");
      fechaEntregaEstimada = fecha === "" ? null : fecha;
    } else {
      // El negociante solo modifica reservas pendientes y solo puede cancelarlas, no confirmarlas.
      exigir(actual.estado === "pendiente", "Solo se pueden modificar reservas pendientes.");
      estado = body.estado === "cancelada" ? "cancelada" : "pendiente";
      fechaEntregaEstimada = actual.fechaEntregaEstimada;
    }

    if ((estado === "confirmada" || estado === "entregada") && datos.metodoPago !== "efectivo") {
      exigir(actual.comprobantePath, "No se puede confirmar la reserva sin el comprobante de pago.");
    }

    await this.tx(async (c) => {
      const lote = await this.lotes.bloquear(actual.loteId, c);
      exigir(lote, "El lote no existe.", 404);
      if (estado !== "cancelada") {
        const disponible = await this.lotes.disponible(actual.loteId, id, c);
        exigir(datos.cantidad <= disponible, "No hay ovas suficientes disponibles en el lote.");
      }
      await this.reservas.actualizar(
        id,
        { ...datos, total: redondear(datos.cantidad * lote.precioUnitario), estado, fechaEntregaEstimada },
        c,
      );
    });
    return this.obtener(sesion, id);
  }

  async eliminar(sesion: Sesion, id: string): Promise<void> {
    const actual = await this.obtener(sesion, id);
    exigir(sesion.rol === "admin" || actual.estado === "pendiente", "Solo puedes eliminar tus reservas pendientes.", 403);
    await this.reservas.eliminar(id);
  }

  /** Paso 1 del comprobante: guardar la imagen. */
  async subirComprobante(sesion: Sesion, body: Record<string, unknown>): Promise<string> {
    const reservaId = texto(body.reservaId);
    const reserva = await this.obtener(sesion, reservaId);
    if (sesion.rol !== "admin") exigir(reserva.estado === "pendiente", "Solo se puede adjuntar a reservas pendientes.");
    return this.comprobantes.guardar(reserva.usuarioId, reserva.id, body.base64, body.tipo);
  }

  /** Paso 2: asociar la imagen guardada a la reserva. */
  async vincularComprobante(sesion: Sesion, id: string, ruta: unknown): Promise<Reserva> {
    const reserva = await this.obtener(sesion, id);
    if (sesion.rol !== "admin") exigir(reserva.estado === "pendiente", "Solo se puede adjuntar a reservas pendientes.");
    const valida =
      typeof ruta === "string" &&
      ruta.startsWith(`${reserva.usuarioId}/${reserva.id}-`) &&
      /\.(jpg|png|webp)$/.test(ruta) &&
      (await this.comprobantes.existe(ruta));
    if (!valida) throw new ErrorHttp(400, "El comprobante no es válido.");
    await this.reservas.actualizarComprobante(id, ruta);
    return this.obtener(sesion, id);
  }
}
