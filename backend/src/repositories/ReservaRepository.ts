import { bd } from "../config/db";
import type { DatosGuardarReserva, RepositorioReservas } from "../interfaces/repositorios";
import type { EstadoReserva, Reserva } from "../tipos";
import type { Consulta } from "./consulta";

const SELECT_RESERVA = `
  select r.id, r.usuario_id, r.lote_id, r.cantidad, r.total, r.metodo_pago, r.requiere_factura,
         r.factura_nombre, r.factura_identificacion, r.factura_email, r.ubicacion_entrega, r.latitud, r.longitud,
         r.fecha_entrega_estimada, r.comprobante_path, r.estado,
         l.codigo as lote_codigo, l.producto, u.nombre as usuario_nombre, u.negocio
  from trucha.reservas r
  join trucha.lotes l on l.id = r.lote_id
  join trucha.usuarios u on u.id = r.usuario_id`;

function aReserva(f: any): Reserva {
  return {
    id: f.id,
    usuarioId: f.usuario_id,
    loteId: f.lote_id,
    cantidad: f.cantidad,
    total: f.total,
    metodoPago: f.metodo_pago,
    requiereFactura: f.requiere_factura,
    facturaNombre: f.factura_nombre ?? "",
    facturaIdentificacion: f.factura_identificacion ?? "",
    facturaEmail: f.factura_email ?? "",
    ubicacionEntrega: f.ubicacion_entrega,
    latitud: f.latitud ?? null,
    longitud: f.longitud ?? null,
    fechaEntregaEstimada: f.fecha_entrega_estimada,
    comprobantePath: f.comprobante_path,
    estado: f.estado,
    loteCodigo: f.lote_codigo,
    producto: f.producto,
    usuarioNombre: f.usuario_nombre,
    negocio: f.negocio ?? "",
  };
}

// El contrato vive en interfaces/repositorios.ts; se re-exporta para no romper importaciones anteriores.
export type { DatosGuardarReserva };

export class ReservaRepository implements RepositorioReservas {
  async todas(c: Consulta = bd): Promise<Reserva[]> {
    const r = await c.query(`${SELECT_RESERVA} order by r.created_at desc`);
    return r.rows.map(aReserva);
  }

  async porUsuario(usuarioId: string, c: Consulta = bd): Promise<Reserva[]> {
    const r = await c.query(`${SELECT_RESERVA} where r.usuario_id = $1 order by r.created_at desc`, [usuarioId]);
    return r.rows.map(aReserva);
  }

  async porId(id: string, c: Consulta = bd): Promise<Reserva | null> {
    const r = await c.query(`${SELECT_RESERVA} where r.id = $1`, [id]);
    return r.rows[0] ? aReserva(r.rows[0]) : null;
  }

  async crear(d: DatosGuardarReserva & { usuarioId: string; loteId: string }, c: Consulta = bd): Promise<string> {
    const r = await c.query(
      `insert into trucha.reservas (usuario_id, lote_id, cantidad, total, metodo_pago, requiere_factura,
         factura_nombre, factura_identificacion, factura_email, ubicacion_entrega, latitud, longitud)
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12) returning id`,
      [d.usuarioId, d.loteId, d.cantidad, d.total, d.metodoPago, d.requiereFactura,
       d.facturaNombre, d.facturaIdentificacion, d.facturaEmail, d.ubicacionEntrega, d.latitud, d.longitud],
    );
    return r.rows[0].id;
  }

  async actualizar(
    id: string,
    d: DatosGuardarReserva & { estado: EstadoReserva; fechaEntregaEstimada: string | null },
    c: Consulta = bd,
  ): Promise<boolean> {
    const r = await c.query(
      `update trucha.reservas set cantidad=$2, total=$3, metodo_pago=$4, requiere_factura=$5,
         factura_nombre=$6, factura_identificacion=$7, factura_email=$8, ubicacion_entrega=$9,
         estado=$10, fecha_entrega_estimada=$11, latitud=$12, longitud=$13 where id=$1`,
      [id, d.cantidad, d.total, d.metodoPago, d.requiereFactura, d.facturaNombre,
       d.facturaIdentificacion, d.facturaEmail, d.ubicacionEntrega, d.estado, d.fechaEntregaEstimada,
       d.latitud, d.longitud],
    );
    return (r.rowCount ?? 0) > 0;
  }

  async actualizarComprobante(id: string, ruta: string, c: Consulta = bd): Promise<boolean> {
    const r = await c.query("update trucha.reservas set comprobante_path = $2 where id = $1", [id, ruta]);
    return (r.rowCount ?? 0) > 0;
  }

  async eliminar(id: string, c: Consulta = bd): Promise<boolean> {
    const r = await c.query("delete from trucha.reservas where id = $1", [id]);
    return (r.rowCount ?? 0) > 0;
  }
}
