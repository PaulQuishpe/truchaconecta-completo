/**
 * Pruebas de la API completa con supertest: peticiones HTTP reales a Express, con
 * repositorios en memoria (sin Supabase). Cubren lo que pide la guía: dos usuarios,
 * paginación, búsqueda, foto, 401, 403, 404, 409, 429 y 503.
 */
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";

import { crearApp } from "../src/app";
import { construirControladores } from "../src/composicion";
import { BYTES_GIF, BYTES_PNG, dependenciasMemoria, LOTE_VALIDO, RESERVA_VALIDA } from "./memoria";

const CLAVE = "Trucha-Segura-9";

async function preparar(opciones: { limiteLogin?: number } = {}) {
  const d = dependenciasMemoria();
  await d.usuarios.crear({ nombre: "Importador", email: "admin@trucha.ec", passwordHash: await bcrypt.hash(CLAVE, 4), telefono: "", negocio: "Importador", rol: "admin" });
  const app = crearApp(construirControladores(d), { registrarPeticiones: false, limiteLogin: opciones.limiteLogin ?? 1000, limiteRegistro: 1000 });

  const entrar = async (email: string) => (await request(app).post("/api/auth/login").send({ email, password: CLAVE })).body.token as string;
  const registrar = async (email: string) =>
    (await request(app).post("/api/auth/registro").send({ nombre: "Negociante", email, password: CLAVE, telefono: "0991234567", negocio: "Criadero" })).body.token as string;
  return { app, d, entrar, registrar };
}

describe("API · cuentas", () => {
  it("registro devuelve 201 con token, refresh y perfil (sin contraseña)", async () => {
    const { app } = await preparar();
    const r = await request(app).post("/api/auth/registro").send({ nombre: "Ana", email: "ana@c.ec", password: CLAVE, telefono: "0991234567", negocio: "Criadero" });
    expect(r.status).toBe(201);
    expect(Object.keys(r.body).sort()).toEqual(["perfil", "refresh", "token"]);
    expect(JSON.stringify(r.body)).not.toContain(CLAVE);
  });

  it("registro con 12345678 responde 400 con el error en el campo password", async () => {
    const { app } = await preparar();
    const r = await request(app).post("/api/auth/registro").send({ nombre: "Ana", email: "ana@c.ec", password: "12345678", telefono: "0991234567", negocio: "Criadero" });
    expect(r.status).toBe(400);
    expect(r.body.campos.password).toMatch(/solo números/);
  });

  it("el token de acceso vence en 15 minutos", async () => {
    const { entrar } = await preparar();
    const datos = jwt.decode(await entrar("admin@trucha.ec")) as jwt.JwtPayload;
    expect(datos.exp! - datos.iat!).toBe(15 * 60);
  });

  it("/auth/token/refrescar entrega un par nuevo y el refresh viejo deja de servir", async () => {
    const { app } = await preparar();
    const { refresh } = (await request(app).post("/api/auth/login").send({ email: "admin@trucha.ec", password: CLAVE })).body;
    const r1 = await request(app).post("/api/auth/token/refrescar").send({ refresh });
    expect(r1.status).toBe(200);
    expect((await request(app).get("/api/auth/perfil").set("Authorization", `Bearer ${r1.body.token}`)).status).toBe(200);
    expect((await request(app).post("/api/auth/token/refrescar").send({ refresh })).status).toBe(401);
  });

  it("un refresh enviado como Bearer responde 401", async () => {
    const { app } = await preparar();
    const { refresh } = (await request(app).post("/api/auth/login").send({ email: "admin@trucha.ec", password: CLAVE })).body;
    expect((await request(app).get("/api/lotes").set("Authorization", `Bearer ${refresh}`)).status).toBe(401);
  });

  it("más de 5 logins por minuto desde la misma IP responde 429", async () => {
    const { app } = await preparar({ limiteLogin: 5 });
    for (let i = 0; i < 5; i++) await request(app).post("/api/auth/login").send({ email: "x@x.ec", password: "mal" });
    expect((await request(app).post("/api/auth/login").send({ email: "x@x.ec", password: "mal" })).status).toBe(429);
  });
});

describe("API · lotes", () => {
  let ctx: Awaited<ReturnType<typeof preparar>>;
  let admin: string;
  beforeEach(async () => {
    ctx = await preparar();
    admin = await ctx.entrar("admin@trucha.ec");
  });
  const conToken = (t: string) => ({ Authorization: `Bearer ${t}` });

  it("sin token responde 401", async () => {
    expect((await request(ctx.app).get("/api/lotes")).status).toBe(401);
  });

  it("el administrador crea (201); el código repetido responde 409 en el campo codigo", async () => {
    expect((await request(ctx.app).post("/api/lotes").set(conToken(admin)).send(LOTE_VALIDO)).status).toBe(201);
    const repetido = await request(ctx.app).post("/api/lotes").set(conToken(admin)).send({ ...LOTE_VALIDO, codigo: "lote-esp-001" });
    expect(repetido.status).toBe(409);
    expect(repetido.body.campos.codigo).toBeDefined();
  });

  it("un negociante no puede crear lotes (403)", async () => {
    const negociante = await ctx.registrar("n@c.ec");
    expect((await request(ctx.app).post("/api/lotes").set(conToken(negociante)).send(LOTE_VALIDO)).status).toBe(403);
  });

  it("con ?page devuelve {count, next, previous, results} de 20 en 20", async () => {
    for (let i = 1; i <= 23; i++) {
      await request(ctx.app).post("/api/lotes").set(conToken(admin)).send({ ...LOTE_VALIDO, codigo: `LOTE-${String(i).padStart(3, "0")}` });
    }
    const p1 = await request(ctx.app).get("/api/lotes?page=1").set(conToken(admin));
    expect([p1.body.count, p1.body.results.length, p1.body.previous]).toEqual([23, 20, null]);
    expect(p1.body.next).toMatch(/page=2/);
    const p2 = await request(ctx.app).get("/api/lotes?page=2").set(conToken(admin));
    expect([p2.body.results.length, p2.body.next]).toEqual([3, null]);
  });

  it("sin ?page sigue devolviendo un arreglo (compatible con la entrega anterior) y acepta ?search", async () => {
    await request(ctx.app).post("/api/lotes").set(conToken(admin)).send(LOTE_VALIDO);
    await request(ctx.app).post("/api/lotes").set(conToken(admin)).send({ ...LOTE_VALIDO, codigo: "OTRO-1", producto: "Ova marrón" });
    const todos = await request(ctx.app).get("/api/lotes").set(conToken(admin));
    expect(Array.isArray(todos.body)).toBe(true);
    const filtrados = await request(ctx.app).get("/api/lotes?search=marr").set(conToken(admin));
    expect(filtrados.body.map((l: { codigo: string }) => l.codigo)).toEqual(["OTRO-1"]);
  });

  it("sube la foto (multipart) y la devuelve como URL completa; GIF y >2 MB responden 400", async () => {
    const lote = (await request(ctx.app).post("/api/lotes").set(conToken(admin)).send(LOTE_VALIDO)).body;
    const ok = await request(ctx.app).post(`/api/lotes/${lote.id}/foto`).set(conToken(admin)).attach("foto", BYTES_PNG, "foto.png");
    expect(ok.status).toBe(200);
    expect(ok.body.foto).toMatch(/^http:\/\/127\.0\.0\.1:\d+\/media\/lotes\/.+\.png$/);

    const gif = await request(ctx.app).post(`/api/lotes/${lote.id}/foto`).set(conToken(admin)).attach("foto", BYTES_GIF, "foto.jpg");
    expect([gif.status, gif.body.error]).toEqual([400, "Solo se aceptan fotos JPG o PNG."]);

    const grande = Buffer.concat([BYTES_PNG, Buffer.alloc(2 * 1024 * 1024)]);
    const pesada = await request(ctx.app).post(`/api/lotes/${lote.id}/foto`).set(conToken(admin)).attach("foto", grande, "grande.png");
    expect([pesada.status, pesada.body.error]).toEqual([400, "La foto no puede superar 2 MB."]);
  });

  it("si la base no responde, la API contesta 503", async () => {
    ctx.d.lotes.todos = async () => {
      throw Object.assign(new Error("connect ECONNREFUSED"), { code: "ECONNREFUSED" });
    };
    const r = await request(ctx.app).get("/api/lotes").set(conToken(admin));
    expect(r.status).toBe(503);
  });
});

describe("API · reservas de dos negociantes", () => {
  it("cada negociante ve solo las suyas; la ajena responde 404", async () => {
    const { app, entrar, registrar } = await preparar();
    const admin = await entrar("admin@trucha.ec");
    const lote = (await request(app).post("/api/lotes").set("Authorization", `Bearer ${admin}`).send(LOTE_VALIDO)).body;
    const ana = await registrar("ana@c.ec");
    const luis = await registrar("luis@c.ec");

    const creada = await request(app).post("/api/reservas").set("Authorization", `Bearer ${ana}`).send({ ...RESERVA_VALIDA, loteId: lote.id });
    expect(creada.status).toBe(201);
    expect(creada.body.latitud).toBe(-0.3786);

    expect((await request(app).get("/api/reservas").set("Authorization", `Bearer ${luis}`)).body).toEqual([]);
    expect((await request(app).get(`/api/reservas/${creada.body.id}`).set("Authorization", `Bearer ${luis}`)).status).toBe(404);
    expect((await request(app).get("/api/reservas").set("Authorization", `Bearer ${admin}`)).body).toHaveLength(1);
  });
});

describe("API · documentación", () => {
  it("/api/docs/ abre Swagger y /api/schema describe las rutas", async () => {
    const { app } = await preparar();
    const docs = await request(app).get("/api/docs/");
    expect(docs.status).toBe(200);
    expect(docs.text).toContain("swagger-ui");
    const esquema = await request(app).get("/api/schema");
    expect(Object.keys(esquema.body.paths)).toEqual(expect.arrayContaining(["/auth/token/refrescar", "/lotes/{id}/foto"]));
  });
});

describe("API · foto en base64 (lo que usa la app)", () => {
  it("acepta { base64 } en JSON y rechaza cantidades fuera de rango", async () => {
    const { app, entrar } = await preparar();
    const admin = await entrar("admin@trucha.ec");
    const lote = (await request(app).post("/api/lotes").set("Authorization", `Bearer ${admin}`).send(LOTE_VALIDO)).body;
    const r = await request(app)
      .post(`/api/lotes/${lote.id}/foto`)
      .set("Authorization", `Bearer ${admin}`)
      .send({ base64: BYTES_PNG.toString("base64"), tipo: "image/png" });
    expect(r.status).toBe(200);
    expect(r.body.foto).toMatch(/\.png$/);
    const grande = await request(app).post("/api/lotes").set("Authorization", `Bearer ${admin}`).send({ ...LOTE_VALIDO, codigo: "X-1", cantidadTotal: 6000000000 });
    expect(grande.status).toBe(400);
  });
});
