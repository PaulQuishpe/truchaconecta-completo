/** LÓGICA PURA: arma el texto que se comparte por WhatsApp, correo, etc. */
import type { MensajeCompartido } from "../ports";
import { enlaceDeLote } from "./interpretarCodigo";

export function enlaceMapa(latitud: number, longitud: number): string {
  return `https://www.google.com/maps?q=${latitud},${longitud}`;
}

/** Datos mínimos de un lote para compartirlo (no depende del módulo lotes). */
export interface LoteCompartible {
  id: string;
  codigo: string;
  producto: string;
  disponible: number;
  precioUnitario: number;
  fechaLlegadaEstimada: string;
}

export function mensajeDeLote(l: LoteCompartible): MensajeCompartido {
  return {
    titulo: l.codigo,
    texto: [
      `${l.codigo} · ${l.producto}`,
      `Disponible: ${l.disponible.toLocaleString("es")} ovas a $${l.precioUnitario.toFixed(3)} c/u`,
      `Llegada estimada: ${l.fechaLlegadaEstimada}`,
      `Código para el escáner de TruchaConecta: ${enlaceDeLote(l.id)}`,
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
    `${r.cantidad.toLocaleString("es")} ovas`,
    `Entrega: ${r.ubicacionEntrega}`,
  ];
  if (r.latitud !== null && r.longitud !== null) lineas.push(`Mapa: ${enlaceMapa(r.latitud, r.longitud)}`);
  return { titulo: `Reserva ${r.loteCodigo}`, texto: lineas.join("\n") };
}
