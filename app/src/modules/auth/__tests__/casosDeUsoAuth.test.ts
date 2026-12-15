import { IniciarSesion } from "../application/usecases/IniciarSesion";
import { RegistrarNegociante } from "../application/usecases/RegistrarNegociante";
import type { Perfil } from "../domain/entities/Perfil";
import type { AuthRepository } from "../domain/ports/AuthRepository";
import type { DatosRegistro } from "../domain/rules/validarAuth";

class AuthEnMemoria implements AuthRepository {
  registrados: DatosRegistro[] = [];
  private aPerfil(d: { nombre?: string; email: string }): Perfil {
    return { id: "1", nombre: d.nombre ?? "Ana", email: d.email, telefono: "0999999999", negocio: "Criadero", rol: "negociante" };
  }
  async iniciarSesion(email: string) {
    return this.aPerfil({ email });
  }
  async registrar(datos: DatosRegistro) {
    this.registrados.push(datos);
    return this.aPerfil(datos);
  }
  async cerrarSesion() {}
  async obtenerPerfilActual() {
    return null;
  }
}

describe("IniciarSesion", () => {
  it("rechaza un correo inválido y una contraseña vacía sin llamar al repositorio", async () => {
    const resultado = await new IniciarSesion(new AuthEnMemoria()).ejecutar({ email: "no-es-correo", password: "" });
    expect(resultado.ok).toBe(false);
    if (!resultado.ok) expect(Object.keys(resultado.errores).sort()).toEqual(["email", "password"]);
  });

  it("normaliza el correo antes de iniciar sesión", async () => {
    const resultado = await new IniciarSesion(new AuthEnMemoria()).ejecutar({ email: "  ANA@Correo.com ", password: "secreta" });
    expect(resultado.ok).toBe(true);
    if (resultado.ok) expect(resultado.perfil.email).toBe("ana@correo.com");
  });
});

describe("RegistrarNegociante", () => {
  const datos: DatosRegistro = { nombre: " Ana Pérez ", email: "ANA@correo.com", password: "Secreta-2026", telefono: "0999999999", negocio: "Criadero Ana" }; // semana 6: mínimo 8

  it("limpia los datos y registra", async () => {
    const repo = new AuthEnMemoria();
    const resultado = await new RegistrarNegociante(repo).ejecutar(datos);
    expect(resultado.ok).toBe(true);
    expect(repo.registrados[0].nombre).toBe("Ana Pérez");
    expect(repo.registrados[0].email).toBe("ana@correo.com");
  });

  it("valida contraseña corta y teléfono con letras", async () => {
    const repo = new AuthEnMemoria();
    const resultado = await new RegistrarNegociante(repo).ejecutar({ ...datos, password: "123", telefono: "abc" });
    expect(resultado.ok).toBe(false);
    if (!resultado.ok) expect(Object.keys(resultado.errores).sort()).toEqual(["password", "telefono"]);
    expect(repo.registrados).toHaveLength(0);
  });
});
