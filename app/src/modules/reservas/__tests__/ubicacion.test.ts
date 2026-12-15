/** Semana 7: el punto GPS de entrega es opcional, pero si se escribe debe ser válido. */
import { validarReserva, type DatosReserva } from "../domain/rules/validarReserva";

const base: DatosReserva = {
  loteId: "1",
  cantidad: "100",
  metodoPago: "efectivo",
  ubicacionEntrega: "Papallacta, vía a Baeza km 3",
  requiereFactura: false,
  facturaNombre: "",
  facturaIdentificacion: "",
  facturaEmail: "",
  fechaEntregaEstimada: "",
  estado: "pendiente",
};

describe("validarReserva · GPS", () => {
  it("sin coordenadas es válida", () => {
    expect(validarReserva(base, { tieneComprobante: false })).toEqual({});
  });
  it("con coordenadas de Quito es válida", () => {
    expect(validarReserva({ ...base, latitud: "-0.2202", longitud: "-78.5122" }, { tieneComprobante: false })).toEqual({});
  });
  it("una sola coordenada o fuera de rango marca el campo", () => {
    expect(Object.keys(validarReserva({ ...base, latitud: "-0.22" }, { tieneComprobante: false }))).toEqual(["longitud"]);
    expect(Object.keys(validarReserva({ ...base, latitud: "95", longitud: "0" }, { tieneComprobante: false }))).toEqual(["latitud"]);
  });
});
