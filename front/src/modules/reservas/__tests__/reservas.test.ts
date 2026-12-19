import { ConfirmarReserva, RegistrarPago, Reservar } from "../application/casosDeUso";
import type { DatosConfirmacion, Reserva } from "../domain/entities/Reserva";
import type { ReservaRepository } from "../domain/ports/ReservaRepository";
import { debeConfirmar, pideComprobante, puedeModificar, validarCantidad, validarConfirmacion, validarPago } from "../domain/rules/reglasReserva";

const HOY = new Date(2027, 0, 20);
const RESERVA = {
  id: "r1", estado: "pendiente", comprobantePath: null, saldo: 1500, fechaConfirmacion: "2027-01-17", total: 1500,
} as unknown as Reserva;
const CONFIRMACION: DatosConfirmacion = {
  fechaEntrega: "2027-02-01", formaEntrega: "domicilio", metodoPago: "contra_entrega",
  ubicacionEntrega: "Vía Papallacta km 12", latitud: -0.36, longitud: -78.14,
};

function repoFalso() {
  const llamadas: string[] = [];
  const repo = {
    crear: jest.fn(async () => { llamadas.push("crear"); return RESERVA; }),
    confirmar: jest.fn(async (_id: string, datos: unknown) => { llamadas.push("confirmar"); return { ...RESERVA, ...(datos as object) } as Reserva; }),
    registrarPago: jest.fn(async () => { llamadas.push("pago"); return RESERVA; }),
  } as unknown as ReservaRepository;
  return { repo, llamadas };
}

describe("reglas de reserva", () => {
  it("cantidad: mínimo y disponible", () => {
    expect(validarCantidad("500", 1000, 28000)).toContain("mínimo");
    expect(validarCantidad("30000", 1000, 28000)).toContain("Solo quedan");
    expect(validarCantidad("10.000", 1000, 28000)).toBeNull();
  });
  it("confirmar: dirección para domicilio y comprobante para transferencia o anticipo", () => {
    expect(validarConfirmacion(CONFIRMACION, false, HOY)).toEqual({});
    expect(validarConfirmacion({ ...CONFIRMACION, ubicacionEntrega: "aquí" }, false, HOY).ubicacionEntrega).toBeDefined();
    expect(validarConfirmacion({ ...CONFIRMACION, formaEntrega: "retiro", ubicacionEntrega: "" }, false, HOY)).toEqual({});
    expect(validarConfirmacion({ ...CONFIRMACION, metodoPago: "anticipo" }, false, HOY).comprobante).toBeDefined();
    expect(validarConfirmacion({ ...CONFIRMACION, metodoPago: "anticipo" }, true, HOY)).toEqual({});
    expect(validarConfirmacion({ ...CONFIRMACION, fechaEntrega: "2027-01-01" }, false, HOY).fechaEntrega).toContain("pasado");
    expect(pideComprobante("tarjeta")).toBe(false);
  });
  it("cuándo se puede modificar y cuándo pedir confirmar", () => {
    expect(puedeModificar(RESERVA)).toBe(true);
    expect(puedeModificar({ estado: "confirmada" })).toBe(false);
    expect(debeConfirmar(RESERVA, HOY)).toBe(true);
    expect(debeConfirmar(RESERVA, new Date(2027, 0, 10))).toBe(false);
  });
  it("pago: mayor que 0 y no mayor que el saldo", () => {
    expect(validarPago(0, 100)).not.toBeNull();
    expect(validarPago(150, 100)).not.toBeNull();
    expect(validarPago(100, 100)).toBeNull();
  });
});

describe("casos de uso de reservas", () => {
  it("Reservar no llama al servidor si la cantidad no sirve", async () => {
    const { repo, llamadas } = repoFalso();
    expect((await new Reservar(repo).ejecutar("v1", "10", 1000, 5000)).ok).toBe(false);
    expect((await new Reservar(repo).ejecutar("v1", "2000", 1000, 5000)).ok).toBe(true);
    expect(llamadas).toEqual(["crear"]);
  });
  it("Confirmar con retiro no envía GPS ni dirección", async () => {
    const { repo } = repoFalso();
    const r = await new ConfirmarReserva(repo).ejecutar(RESERVA, { ...CONFIRMACION, formaEntrega: "retiro" }, HOY);
    expect(r.ok).toBe(true);
    expect(repo.confirmar).toHaveBeenCalledWith("r1", expect.objectContaining({ formaEntrega: "retiro", latitud: null, ubicacionEntrega: "" }));
  });
  it("RegistrarPago valida contra el saldo", async () => {
    const { repo, llamadas } = repoFalso();
    expect((await new RegistrarPago(repo).ejecutar(RESERVA, 2000)).ok).toBe(false);
    expect((await new RegistrarPago(repo).ejecutar(RESERVA, 750)).ok).toBe(true);
    expect(llamadas).toEqual(["pago"]);
  });
});
