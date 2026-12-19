/** LÓGICA PURA: arma el texto que se comparte por WhatsApp, correo, etc. */
import type { MensajeCompartido } from "../ports";
import { enlaceDeVenta } from "./interpretarCodigo";

export function enlaceMapa(latitud: number, longitud: number): string {
  return `https://www.google.com/maps?q=${latitud},${longitud}`;
}

/** Datos mínimos de una venta para compartirla (no depende del módulo ventas). */
export interface VentaCompartible {
  id: string;
  codigo: string;
  talla: string;
  disponible: number;
  precioUnitario: number;
  fechaEntrega: string;
}

export function mensajeDeVenta(v: VentaCompartible): MensajeCompartido {
  return {
    titulo: v.codigo,
    texto: [
      `${v.codigo} · Alevines de trucha arcoíris ${v.talla}`.trim(),
      `Disponibles: ${v.disponible.toLocaleString("es")} a $${v.precioUnitario.toFixed(2)} c/u`,
      `Entrega tentativa: ${v.fechaEntrega}`,
      `Código para el escáner de TruchaConecta: ${enlaceDeVenta(v.id)}`,
    ].join("\n"),
  };
}

export interface ReservaCompartible {
  loteCodigo: string;
  cantidad: number;
  ubicacionEntrega: string;
  latitud: number | null;
  longitud: number | null;
}

export function mensajeDeReserva(r: ReservaCompartible): MensajeCompartido {
  const lineas = [
    `Reserva TruchaConecta · ${r.loteCodigo}`,
    `${r.cantidad.toLocaleString("es")} alevines`,
    `Entrega: ${r.ubicacionEntrega}`,
  ];
  if (r.latitud !== null && r.longitud !== null) lineas.push(`Mapa: ${enlaceMapa(r.latitud, r.longitud)}`);
  return { titulo: `Reserva ${r.loteCodigo}`, texto: lineas.join("\n") };
}
