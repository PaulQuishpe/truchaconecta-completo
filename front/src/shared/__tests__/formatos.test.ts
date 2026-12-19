import { diasHasta, dinero, fechaCorta, leerEntero, leerMonto, miles, precio } from "../formatos";

describe("formatos de Ecuador", () => {
  it("miles, dinero y precio por alevín", () => {
    expect(miles(159000)).toBe("159.000");
    expect(dinero(25250)).toBe("$25.250,00");
    expect(dinero(375.5)).toBe("$375,50");
    expect(precio(0.15)).toBe("$0,15");
    expect(precio(0.045)).toBe("$0,045");
  });
  it("fechas cortas y días que faltan", () => {
    expect(fechaCorta("2027-02-01")).toBe("1 feb 2027");
    expect(fechaCorta(null)).toBe("—");
    expect(diasHasta("2027-02-01", new Date(2027, 0, 17))).toBe(15);
  });
  it("lee números escritos por la persona", () => {
    expect(leerEntero("1.500")).toBe(1500);
    expect(Number.isNaN(leerEntero("abc"))).toBe(true);
    expect(leerMonto("6.750,50")).toBe(6750.5);
    expect(leerMonto("0,15")).toBe(0.15);
    expect(Number.isNaN(leerMonto("1,2,3"))).toBe(true);
  });
});
