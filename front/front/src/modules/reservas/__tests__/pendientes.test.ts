import type { Reserva } from "../domain/entities/Reserva";
import { calcularPendientes } from "../domain/rules/pendientes";

const base = {
  usuarioId: "u", loteId: "l", loteCodigo: "ALV-1", producto: "Alevín", talla: "4 cm", precioUnitario: 0.2,
  fechaEntregaVenta: "2027-01-20", fechaConfirmacion: "2027-01-05", puntoRetiro: "", cantidad: 1000, total: 200,
  metodoPago: "", formaEntrega: "", ubicacionEntrega: "", latitud: null, longitud: null, fechaEntregaEstimada: null,
  confirmadaEn: null, entregadaEn: null, creadoEn: "2026-12-01", comprobantePath: null, prioridad: 1, usuarioNombre: "Ana", negocio: "X",
} as const;

const r = (id: string, cambios: Partial<Reserva>): Reserva => ({ ...base, id, montoPagado: 0, saldo: 200, estado: "pendiente", ...cambios }) as Reserva;

describe("calcularPendientes", () => {
  const hoy = new Date("2027-01-15T12:00:00");
  const lista = [
    r("pend", {}),
    r("conf-pronto", { estado: "confirmada", fechaEntregaEstimada: "2027-01-18" }),
    r("conf-lejos", { estado: "confirmada", fechaEntregaEstimada: "2027-03-01", montoPagado: 200, saldo: 0 }),
    r("entregada-debe", { estado: "entregada", saldo: 50, montoPagado: 150 }),
    r("cancelada", { estado: "cancelada" }),
  ];

  it("separa sin confirmar, por cobrar y entregas de esta semana", () => {
    const p = calcularPendientes(lista, hoy);
    expect(p.sinConfirmar.map((x) => x.id)).toEqual(["pend"]);
    expect(p.porCobrar.map((x) => x.id)).toEqual(["conf-pronto", "entregada-debe"]);
    expect(p.entregas.map((x) => x.id)).toEqual(["conf-pronto"]);
    expect(p.totalPorCobrar).toBe(250);
  });

  it("sin reservas no hay nada pendiente", () => {
    const p = calcularPendientes([], hoy);
    expect(p.sinConfirmar.length + p.porCobrar.length + p.entregas.length).toBe(0);
  });
});

import { cantidadesRapidas } from "../domain/rules/reglasReserva";

describe("cantidadesRapidas", () => {
  it("respeta el mínimo, lo disponible y termina en «Todo»", () => {
    expect(cantidadesRapidas(1000, 100000)).toEqual([5000, 10000, 20000, 100000]);
    expect(cantidadesRapidas(8000, 15000)).toEqual([10000, 15000]);
    expect(cantidadesRapidas(1000, 3000)).toEqual([3000]);
    expect(cantidadesRapidas(5000, 2000)).toEqual([]);
  });
});

import { puedeCancelar, puedeModificar } from "../domain/rules/reglasReserva";

describe("CRUD del criadero sobre su reserva", () => {
  it("cambia la cantidad solo antes de confirmar; cancela hasta que sale en camino", () => {
    expect([puedeModificar({ estado: "pendiente" }), puedeModificar({ estado: "confirmada" })]).toEqual([true, false]);
    expect(["pendiente", "confirmada", "en_camino", "entregada", "cancelada"].map((estado) => puedeCancelar({ estado: estado as never }))).toEqual([
      true, true, false, false, false,
    ]);
  });
});
