/**
 * Pruebas del gestor de sesión y del cliente HTTP (semana 6), con un almacén en memoria
 * y un "fetch" falso: no se necesita teléfono ni servidor.
 */
import { ErrorApi, leerError, peticion, usarGestorSesion } from "../clienteApi";
import { GestorSesion } from "../gestorSesion";
import type { AlmacenTokens, Tokens } from "../tokens";

class AlmacenMemoria implements AlmacenTokens {
  constructor(public tokens: Tokens | null = null) {}
  async leer() {
    return this.tokens;
  }
  async guardar(t: Tokens) {
    this.tokens = t;
  }
  async borrar() {
    this.tokens = null;
  }
}

const respuesta = (estado: number, cuerpo?: unknown) =>
  ({ status: estado, ok: estado >= 200 && estado < 300, json: async () => cuerpo }) as unknown as Response;

describe("GestorSesion", () => {
  it("single-flight: 5 renovaciones simultáneas hacen UNA sola llamada al servidor", async () => {
    const renovar = jest.fn(async () => ({ access: "nuevo", refresh: "refresh-2" }));
    const gestor = new GestorSesion(new AlmacenMemoria({ access: "viejo", refresh: "refresh-1" }), renovar);
    const resultados = await Promise.all([1, 2, 3, 4, 5].map(() => gestor.renovar()));
    expect(resultados).toEqual([true, true, true, true, true]);
    expect(renovar).toHaveBeenCalledTimes(1);
    await expect(gestor.obtenerAcceso()).resolves.toBe("nuevo");
  });

  it("guarda el refresh nuevo (rotación) en el almacén", async () => {
    const almacen = new AlmacenMemoria({ access: "a", refresh: "r1" });
    await new GestorSesion(almacen, async () => ({ access: "b", refresh: "r2" })).renovar();
    expect(almacen.tokens).toEqual({ access: "b", refresh: "r2" });
  });

  it("sin refresh (sesión de la versión anterior) no intenta renovar", async () => {
    const renovar = jest.fn();
    await expect(new GestorSesion(new AlmacenMemoria({ access: "a", refresh: null }), renovar).renovar()).resolves.toBe(false);
    expect(renovar).not.toHaveBeenCalled();
  });

  it("expirar borra los tokens y avisa a quien escucha", async () => {
    const almacen = new AlmacenMemoria({ access: "a", refresh: "r" });
    const gestor = new GestorSesion(almacen, jest.fn());
    const oyente = jest.fn();
    gestor.alExpirar(oyente);
    await gestor.expirar();
    expect(almacen.tokens).toBeNull();
    expect(oyente).toHaveBeenCalled();
  });
});

describe("clienteApi.peticion", () => {
  const fetchOriginal = globalThis.fetch;
  beforeEach(() => {
    process.env.EXPO_PUBLIC_API_URL = "http://192.168.1.15:3000/api";
  });
  afterEach(() => {
    globalThis.fetch = fetchOriginal;
  });

  it("envía Authorization: Bearer con el access", async () => {
    usarGestorSesion(new GestorSesion(new AlmacenMemoria({ access: "A1", refresh: "R1" }), jest.fn()));
    const fetchFalso = jest.fn(async () => respuesta(200, []));
    globalThis.fetch = fetchFalso as unknown as typeof fetch;
    await peticion("GET", "/lotes");
    const [url, opciones] = fetchFalso.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("http://192.168.1.15:3000/api/lotes");
    expect((opciones.headers as Record<string, string>).Authorization).toBe("Bearer A1");
  });

  it("ante un 401 renueva el token UNA vez y repite la petición", async () => {
    usarGestorSesion(new GestorSesion(new AlmacenMemoria({ access: "vencido", refresh: "R1" }), async () => ({ access: "fresco", refresh: "R2" })));
    const fetchFalso = jest.fn().mockResolvedValueOnce(respuesta(401, { error: "vencido" })).mockResolvedValueOnce(respuesta(200, [{ id: "1" }]));
    globalThis.fetch = fetchFalso as unknown as typeof fetch;
    await expect(peticion("GET", "/lotes")).resolves.toEqual([{ id: "1" }]);
    const segunda = fetchFalso.mock.calls[1][1] as RequestInit;
    expect((segunda.headers as Record<string, string>).Authorization).toBe("Bearer fresco");
  });

  it("si la renovación falla, cierra la sesión y lanza 401", async () => {
    const almacen = new AlmacenMemoria({ access: "vencido", refresh: "R1" });
    const gestor = new GestorSesion(almacen, async () => {
      throw new Error("refresh vencido");
    });
    const oyente = jest.fn();
    gestor.alExpirar(oyente);
    usarGestorSesion(gestor);
    globalThis.fetch = jest.fn(async () => respuesta(401, { error: "vencido" })) as unknown as typeof fetch;
    await expect(peticion("GET", "/lotes")).rejects.toMatchObject({ estado: 401 });
    expect(almacen.tokens).toBeNull();
    expect(oyente).toHaveBeenCalled();
  });

  it("los errores por campo del servidor llegan en ErrorApi.campos", async () => {
    usarGestorSesion(new GestorSesion(new AlmacenMemoria({ access: "A", refresh: "R" }), jest.fn()));
    globalThis.fetch = jest.fn(async () => respuesta(409, { error: "Ya existe un lote con ese código.", campos: { codigo: "Ya existe un lote con ese código." } })) as unknown as typeof fetch;
    const error = (await peticion("POST", "/lotes", {}).catch((e) => e)) as ErrorApi;
    expect(error.estado).toBe(409);
    expect(error.campos.codigo).toMatch(/Ya existe/);
  });

  it("una petición pública (login) con 401 NO intenta renovar", async () => {
    const renovar = jest.fn();
    usarGestorSesion(new GestorSesion(new AlmacenMemoria({ access: "A", refresh: "R" }), renovar));
    globalThis.fetch = jest.fn(async () => respuesta(401, { error: "Correo o contraseña incorrectos." })) as unknown as typeof fetch;
    await expect(peticion("POST", "/auth/login", {}, { publica: true })).rejects.toThrow(/incorrectos/);
    expect(renovar).not.toHaveBeenCalled();
  });

  it("con FormData no escribe Content-Type (fetch agrega el boundary)", async () => {
    usarGestorSesion(new GestorSesion(new AlmacenMemoria({ access: "A", refresh: "R" }), jest.fn()));
    const fetchFalso = jest.fn(async () => respuesta(200, {}));
    globalThis.fetch = fetchFalso as unknown as typeof fetch;
    await peticion("POST", "/lotes/1/foto", undefined, { formulario: new FormData() });
    const opciones = (fetchFalso.mock.calls[0] as unknown as [string, RequestInit])[1];
    expect((opciones.headers as Record<string, string>)["Content-Type"]).toBeUndefined();
  });
});

describe("leerError (formato de Django REST Framework)", () => {
  it("toma 'detail' como mensaje general", () => {
    expect(leerError({ detail: "La reserva no existe." }, 404)).toEqual({ mensaje: "La reserva no existe.", campos: {} });
  });
  it("convierte {campo: [mensajes]} en mensajes por casilla", () => {
    const r = leerError({ password: ["Muy corta.", "Muy común."], email: ["Ese correo ya está registrado."] }, 400);
    expect(r.campos).toEqual({ password: "Muy corta. Muy común.", email: "Ese correo ya está registrado." });
    expect(r.mensaje).toBe("Muy corta. Muy común.");
  });
  it("un 409 con detail y campo lleva ambos", () => {
    const r = leerError({ detail: "Ya existe un lote con ese código.", codigo: ["Ya existe un lote con ese código."] }, 409);
    expect(r).toEqual({ mensaje: "Ya existe un lote con ese código.", campos: { codigo: "Ya existe un lote con ese código." } });
  });
  it("429 sin cuerpo da un mensaje en español", () => {
    expect(leerError(null, 429).mensaje).toMatch(/Demasiados intentos/);
  });
});

import { urlApiEnNavegador } from "../clienteApi";

describe("urlApiEnNavegador (versión para el computador)", () => {
  it("en localhost usa el servidor de la misma máquina", () => {
    expect(urlApiEnNavegador({ hostname: "localhost", protocol: "http:" })).toBe("http://localhost:8000/api");
  });
  it("fuera de localhost (o en el celular) usa el .env", () => {
    expect(urlApiEnNavegador({ hostname: "192.168.1.10", protocol: "http:" })).toBeNull();
    expect(urlApiEnNavegador(undefined)).toBeNull();
  });
});
