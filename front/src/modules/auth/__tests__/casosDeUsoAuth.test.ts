import { CrearAdministrador } from "../application/usecases/Administradores";
import type { AdministradoresRepository } from "../domain/ports/AdministradoresRepository";
import { IniciarSesion } from "../application/usecases/IniciarSesion";
import { RegistrarNegociante } from "../application/usecases/RegistrarNegociante";
import type { Perfil } from "../domain/entities/Perfil";
import type { AuthRepository } from "../domain/ports/AuthRepository";
import type { DatosAdministrador, DatosRegistro } from "../domain/rules/validarAuth";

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

describe("IniciarSesion con modo de ingreso", () => {
  class Repo extends AuthEnMemoria {
    cerradas = 0;
    constructor(private readonly rol: "admin" | "negociante") {
      super();
    }
    async iniciarSesion(email: string): Promise<Perfil> {
      return { id: "1", nombre: "X", email, telefono: "", negocio: "", rol: this.rol };
    }
    async cerrarSesion() {
      this.cerradas += 1;
    }
  }

  it("una cuenta de criadero no entra eligiendo «Administrador» y se cierra la sesión", async () => {
    const repo = new Repo("negociante");
    const r = await new IniciarSesion(repo).ejecutar({ email: "ana@criadero.ec", password: "x", modo: "admin" });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.errores.modo).toContain("criadero");
    expect(repo.cerradas).toBe(1);
  });

  it("el administrador entra eligiendo «Administrador» y el criadero eligiendo «Criadero»", async () => {
    expect((await new IniciarSesion(new Repo("admin")).ejecutar({ email: "a@t.ec", password: "x", modo: "admin" })).ok).toBe(true);
    expect((await new IniciarSesion(new Repo("negociante")).ejecutar({ email: "a@t.ec", password: "x", modo: "criadero" })).ok).toBe(true);
  });
});

describe("CrearAdministrador", () => {
  class AdminsEnMemoria implements AdministradoresRepository {
    creados: DatosAdministrador[] = [];
    async listar() {
      return [];
    }
    async crear(datos: DatosAdministrador): Promise<Perfil> {
      this.creados.push(datos);
      return { id: "9", nombre: datos.nombre, email: datos.email, telefono: datos.telefono, negocio: "Importador", rol: "admin" };
    }
  }

  it("no llama al servidor si faltan datos o la clave es débil (y no pide «negocio»)", async () => {
    const repo = new AdminsEnMemoria();
    const r = await new CrearAdministrador(repo).ejecutar({ nombre: "Al", email: "x", password: "12345678", telefono: "12" });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(Object.keys(r.errores).sort()).toEqual(["email", "nombre", "password", "telefono"]);
    expect(repo.creados).toHaveLength(0);
  });

  it("limpia el correo y crea un perfil de administrador", async () => {
    const repo = new AdminsEnMemoria();
    const r = await new CrearAdministrador(repo).ejecutar({ nombre: " Socio Uno ", email: " SOCIO@Trucha.ec ", password: "Socio-2026x", telefono: "0991234567" });
    expect(r.ok).toBe(true);
    expect(repo.creados[0].email).toBe("socio@trucha.ec");
    if (r.ok) expect(r.perfil.rol).toBe("admin");
  });
});
