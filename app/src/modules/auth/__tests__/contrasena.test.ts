/** Semana 6: mismas reglas de contraseña que el servidor (mínimo 8, no solo números, no común). */
import { problemaContrasena } from "../domain/rules/validarAuth";

describe("problemaContrasena", () => {
  it("rechaza 12345678 (prueba 3 de la lista de aceptación)", () => {
    expect(problemaContrasena("12345678")).toBe("La contraseña no puede tener solo números.");
  });
  it("rechaza menos de 8 caracteres y contraseñas comunes", () => {
    expect(problemaContrasena("Ab-12")).toMatch(/8 caracteres/);
    expect(problemaContrasena("password1")).toMatch(/común/);
  });
  it("acepta una contraseña segura", () => {
    expect(problemaContrasena("Trucha-Segura-9")).toBeUndefined();
  });
});
