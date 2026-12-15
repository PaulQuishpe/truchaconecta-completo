import { bd } from "../config/db";
import type { Lote, NuevoLote } from "../tipos";
import type { Consulta } from "./consulta";

// El lote con lo que queda sin reservar (las reservas canceladas no cuentan).
const SELECT_LOTE = `
  select l.id, l.codigo, l.producto, l.origen, l.cantidad_total, l.precio_unitario,
         l.fecha_importacion, l.fecha_llegada_estimada, l.estado, l.doc_sanitaria,
         (l.cantidad_total - coalesce((select sum(r.cantidad)::int from trucha.reservas r
           where r.lote_id = l.id and r.estado <> 'cancelada'), 0)) as disponible
  from trucha.lotes l`;

function aLote(f: any): Lote {
  return {
    id: f.id,
    codigo: f.codigo,
    producto: f.producto,
    origen: f.origen,
    cantidadTotal: f.cantidad_total,
    precioUnitario: f.precio_unitario,
    fechaImportacion: f.fecha_importacion,
    fechaLlegadaEstimada: f.fecha_llegada_estimada,
    estado: f.estado,
    docSanitaria: f.doc_sanitaria ?? "",
    disponible: f.disponible,
  };
}

export class LoteRepository {
  async todos(c: Consulta = bd): Promise<Lote[]> {
    const r = await c.query(`${SELECT_LOTE} order by l.fecha_llegada_estimada, l.codigo`);
    return r.rows.map(aLote);
  }

  async porId(id: string, c: Consulta = bd): Promise<Lote | null> {
    const r = await c.query(`${SELECT_LOTE} where l.id = $1`, [id]);
    return r.rows[0] ? aLote(r.rows[0]) : null;
  }

  /** Bloquea la fila hasta terminar la transacción: evita sobre-reservas simultáneas. */
  async bloquear(id: string, c: Consulta): Promise<{ id: string; precioUnitario: number } | null> {
    const r = await c.query("select id, precio_unitario from trucha.lotes where id = $1 for update", [id]);
    return r.rows[0] ? { id: r.rows[0].id, precioUnitario: r.rows[0].precio_unitario } : null;
  }

  /** Lo que queda disponible, sin contar una reserva (cuando se está editando esa misma). */
  async disponible(id: string, excluirReservaId: string | null, c: Consulta = bd): Promise<number> {
    const r = await c.query(
      `select l.cantidad_total - coalesce(sum(r.cantidad) filter (
                where r.estado <> 'cancelada' and ($2::uuid is null or r.id <> $2::uuid)), 0)::int as disponible
       from trucha.lotes l left join trucha.reservas r on r.lote_id = l.id
       where l.id = $1 group by l.id`,
      [id, excluirReservaId],
    );
    return r.rows[0]?.disponible ?? 0;
  }

  async crear(l: NuevoLote, c: Consulta = bd): Promise<string> {
    const r = await c.query(
      `insert into trucha.lotes (codigo, producto, origen, cantidad_total, precio_unitario,
         fecha_importacion, fecha_llegada_estimada, estado, doc_sanitaria)
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9) returning id`,
      [l.codigo, l.producto, l.origen, l.cantidadTotal, l.precioUnitario, l.fechaImportacion,
       l.fechaLlegadaEstimada, l.estado, l.docSanitaria || null],
    );
    return r.rows[0].id;
  }

  async actualizar(id: string, l: NuevoLote, c: Consulta = bd): Promise<boolean> {
    const r = await c.query(
      `update trucha.lotes set codigo=$2, producto=$3, origen=$4, cantidad_total=$5, precio_unitario=$6,
         fecha_importacion=$7, fecha_llegada_estimada=$8, estado=$9, doc_sanitaria=$10 where id=$1`,
      [id, l.codigo, l.producto, l.origen, l.cantidadTotal, l.precioUnitario, l.fechaImportacion,
       l.fechaLlegadaEstimada, l.estado, l.docSanitaria || null],
    );
    return (r.rowCount ?? 0) > 0;
  }

  async eliminar(id: string, c: Consulta = bd): Promise<boolean> {
    const r = await c.query("delete from trucha.lotes where id = $1", [id]);
    return (r.rowCount ?? 0) > 0;
  }
}
