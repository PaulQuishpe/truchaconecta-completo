/** Pruebas de las REGLAS DE NEGOCIO con repositorios en memoria (no se toca la base). */
import { describe, expect, it } from "vitest";

import { ErrorHttp } from "../src/errors";
import { AuthService } from "../src/services/AuthService";
import { LoteService, TAMANO_PAGINA } from "../src/services/LoteService";
import { ReservaService } from "../src/services/ReservaService";
import type { Sesion } from "../src/tipos";
import { BYTES_GIF, BYTES_PNG, dependenciasMemoria, LOTE_VALIDO, RESERVA_VALIDA } from "./memoria";

/** Ejecuta una promesa que debe fallar y devuelve el ErrorHttp. */
async function falla(promesa: Promise<unknown>): Promise<ErrorHttp> {
  try {
    await promesa;
  } catch (e) {
    if (e instanceof ErrorHttp) return e;
    throw e;
  }
  throw new Error("Se esperaba un error y no ocurrió");
}

function armar() {
  const d = dependenciasMemoria();
  return {
    d,
    lotes: new LoteService(d.lotes, d.archivos),
    reservas: new ReservaService(d.reservas, d.lotes, d.comprobantes, d.transaccion),
    auth: new AuthService(d.usuarios, d.sesiones),
  };
}

describe("LoteService", () => {
  it("el código no se repite (sin distinguir mayúsculas) y responde 409 en el campo codigo", async () => {
    const { lotes } = armar();
    await lotes.crear(LOTE_VALIDO);
    const error = await falla(lotes.crear({ ...LOTE_VALIDO, codigo: "lote-esp-001" }));
    expect(error.estado).toBe(409);
    expect(error.campos?.codigo).toMatch(/Ya existe/);
  });

  it("al editar, conservar su propio código no es conflicto", async () => {
    const { lotes } = armar();
    const lote = await lotes.crear(LOTE_VALIDO);
    const editado = await lotes.actualizar(lote.id, { ...LOTE_VALIDO, estado: "en_transito" });
    expect(editado.estado).toBe("en_transito");
  });

  it("pagina de 20 en 20 y una página inexistente responde 404", async () => {
    const { lotes } = armar();
    for (let i = 1; i <= 25; i++) await lotes.crear({ ...LOTE_VALIDO, codigo: `LOTE-${String(i).padStart(3, "0")}` });
    const primera = await lotes.buscar({}, 1);
    const segunda = await lotes.buscar({}, 2);
    expect(primera.total).toBe(25);
    expect(primera.lotes).toHaveLength(TAMANO_PAGINA);
    expect(segunda.lotes).toHaveLength(5);
    expect((await falla(lotes.buscar({}, 3))).estado).toBe(404);
  });

  it("busca por texto y filtra por estado", async () => {
    const { lotes } = armar();
    await lotes.crear({ ...LOTE_VALIDO, codigo: "LOTE-A", producto: "Ova arcoíris" });
    await lotes.crear({ ...LOTE_VALIDO, codigo: "LOTE-B", producto: "Ova marrón", estado: "recibido" });
    expect((await lotes.filtrar({ texto: "marrón" })).map((l) => l.codigo)).toEqual(["LOTE-B"]);
    expect((await lotes.filtrar({ estado: "planificado" })).map((l) => l.codigo)).toEqual(["LOTE-A"]);
  });

  it("guarda la foto PNG y reemplaza la anterior (no deja archivos huérfanos)", async () => {
    const { lotes, d } = armar();
    const lote = await lotes.crear(LOTE_VALIDO);
    await lotes.subirFoto(lote.id, { buffer: BYTES_PNG, size: BYTES_PNG.length });
    const conFoto = await lotes.subirFoto(lote.id, { buffer: BYTES_PNG, size: BYTES_PNG.length });
    expect(conFoto.foto).toMatch(/^lotes\/.+\.png$/);
    expect(d.archivos.archivos.size).toBe(1);
  });

  it("rechaza un GIF y una foto de más de 2 MB con 400", async () => {
    const { lotes } = armar();
    const lote = await lotes.crear(LOTE_VALIDO);
    expect((await falla(lotes.subirFoto(lote.id, { buffer: BYTES_GIF, size: BYTES_GIF.length }))).campos?.foto).toMatch(/JPG o PNG/);
    expect((await falla(lotes.subirFoto(lote.id, { buffer: BYTES_PNG, size: 2 * 1024 * 1024 + 1 }))).campos?.foto).toMatch(/2 MB/);
  });
});

describe("ReservaService (privacidad y reglas)", () => {
  async function conLoteYNegociantes() {
    const base = armar();
    const lote = await base.lotes.crear({ ...LOTE_VALIDO, cantidadTotal: 10000 });
    const ana = await base.d.usuarios.crear({ nombre: "Ana", email: "ana@c.ec", passwordHash: "x", telefono: "0999999999", negocio: "A", rol: "negociante" });
    const luis = await base.d.usuarios.crear({ nombre: "Luis", email: "luis@c.ec", passwordHash: "x", telefono: "0999999999", negocio: "L", rol: "negociante" });
    const sAna: Sesion = { id: ana.id, rol: "negociante" };
    const sLuis: Sesion = { id: luis.id, rol: "negociante" };
    return { ...base, lote, sAna, sLuis };
  }

  it("guarda el punto GPS de entrega", async () => {
    const { reservas, lote, sAna } = await conLoteYNegociantes();
    const r = await reservas.crear(sAna, { ...RESERVA_VALIDA, loteId: lote.id });
    expect([r.latitud, r.longitud]).toEqual([-0.3786, -78.1427]);
  });

  it("la reserva de otro negociante responde 404 (no revela que existe)", async () => {
    const { reservas, lote, sAna, sLuis } = await conLoteYNegociantes();
    const r = await reservas.crear(sAna, { ...RESERVA_VALIDA, loteId: lote.id });
    expect((await falla(reservas.obtener(sLuis, r.id))).estado).toBe(404);
    expect(await reservas.listar(sLuis)).toHaveLength(0);
  });

  it("no permite reservar más ovas de las disponibles", async () => {
    const { reservas, lote, sAna } = await conLoteYNegociantes();
    const error = await falla(reservas.crear(sAna, { ...RESERVA_VALIDA, cantidad: 10001, loteId: lote.id }));
    expect(error.message).toMatch(/suficientes/);
  });

  it("el negociante no puede confirmar su propia reserva", async () => {
    const { reservas, lote, sAna } = await conLoteYNegociantes();
    const r = await reservas.crear(sAna, { ...RESERVA_VALIDA, loteId: lote.id });
    const editada = await reservas.actualizar(sAna, r.id, { ...RESERVA_VALIDA, estado: "confirmada" });
    expect(editada.estado).toBe("pendiente");
  });
});

describe("AuthService (JWT acceso + refresh con rotación)", () => {
  const registro = { nombre: "Ana Pérez", email: "ana@correo.ec", password: "Trucha-Segura-9", telefono: "0991234567", negocio: "Criadero Ana" };

  it("junta TODOS los errores del registro en una sola respuesta", async () => {
    const { auth } = armar();
    const error = await falla(auth.registrar({ ...registro, password: "12345678", telefono: "abc" }));
    expect(error.estado).toBe(400);
    expect(Object.keys(error.campos ?? {}).sort()).toEqual(["password", "telefono"]);
  });

  it("correo repetido responde 409 en el campo email", async () => {
    const { auth } = armar();
    await auth.registrar(registro);
    const error = await falla(auth.registrar(registro));
    expect([error.estado, Object.keys(error.campos ?? {})]).toEqual([409, ["email"]]);
  });

  it("login con clave incorrecta responde 401", async () => {
    const { auth } = armar();
    await auth.registrar(registro);
    expect((await falla(auth.iniciarSesion({ email: registro.email, password: "otra-clave-99" }))).estado).toBe(401);
  });

  it("el refresh se usa UNA vez: el segundo uso falla y cierra las sesiones", async () => {
    const { auth, d } = armar();
    const { refresh } = await auth.registrar(registro);
    const nuevo = await auth.refrescar({ refresh });
    expect(nuevo.refresh).not.toBe(refresh);
    expect((await falla(auth.refrescar({ refresh }))).estado).toBe(401);
    expect(d.sesiones.vigentes.size).toBe(0);
  });

  it("un token de acceso no sirve como refresh", async () => {
    const { auth } = armar();
    const { token } = await auth.registrar(registro);
    expect((await falla(auth.refrescar({ refresh: token }))).estado).toBe(401);
  });
});
