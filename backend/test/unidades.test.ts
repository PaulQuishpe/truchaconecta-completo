/** Pruebas de funciones puras: validaciones y límite de intentos (sin base, sin red). */
import express from "express";
import request from "supertest";
import { describe, expect, it } from "vitest";

import { esErrorDeConexion } from "../src/middlewares/errorHandler";
import { limiteIntentos } from "../src/middlewares/limiteIntentos";
import { detectarTipoImagen, leerCoordenadas, problemasContrasena } from "../src/validaciones";
import { BYTES_GIF, BYTES_JPG, BYTES_PNG } from "./memoria";

describe("problemasContrasena", () => {
  it("rechaza 12345678: solo números y además común", () => {
    const problemas = problemasContrasena("12345678");
    expect(problemas.join(" ")).toMatch(/solo números/);
    expect(problemas.join(" ")).toMatch(/común/);
  });
  it("rechaza contraseñas de menos de 8 caracteres", () => {
    expect(problemasContrasena("Ab-1")).toContain("La contraseña debe tener al menos 8 caracteres.");
  });
  it("rechaza una contraseña que contiene el usuario del correo", () => {
    expect(problemasContrasena("carlos2026!", { email: "carlos@correo.ec" }).join(" ")).toMatch(/correo/);
  });
  it("acepta una contraseña segura", () => {
    expect(problemasContrasena("Trucha-Segura-9", { email: "ana@correo.ec" })).toEqual([]);
  });
});

describe("detectarTipoImagen (número mágico)", () => {
  it("reconoce JPG y PNG por su contenido", () => {
    expect(detectarTipoImagen(BYTES_JPG)).toBe("jpg");
    expect(detectarTipoImagen(BYTES_PNG)).toBe("png");
  });
  it("rechaza un GIF aunque se llame foto.jpg", () => {
    expect(detectarTipoImagen(BYTES_GIF)).toBeNull();
  });
});

describe("leerCoordenadas", () => {
  it("sin coordenadas devuelve null en ambas", () => {
    expect(leerCoordenadas({})).toEqual({ latitud: null, longitud: null });
  });
  it("acepta números o textos dentro del rango", () => {
    expect(leerCoordenadas({ latitud: "-0.22", longitud: -78.51 })).toEqual({ latitud: -0.22, longitud: -78.51 });
  });
  it("rechaza una latitud imposible", () => {
    expect(() => leerCoordenadas({ latitud: 95, longitud: 0 })).toThrow(/latitud/);
  });
});

describe("esErrorDeConexion (503)", () => {
  it("reconoce Supabase caído o sin red", () => {
    expect(esErrorDeConexion({ code: "ECONNREFUSED" })).toBe(true);
    expect(esErrorDeConexion({ code: "08006" })).toBe(true);
    expect(esErrorDeConexion({ code: "23505" })).toBe(false);
  });
});

describe("limiteIntentos (429)", () => {
  function appCon(reloj: { t: number }) {
    const app = express();
    app.post("/login", limiteIntentos({ maximo: 5, ventanaMs: 60_000, ahora: () => reloj.t }), (_q, r) => r.json({ ok: true }));
    return app;
  }

  it("deja pasar 5 intentos y bloquea el sexto con 429 y Retry-After", async () => {
    const app = appCon({ t: 0 });
    for (let i = 0; i < 5; i++) expect((await request(app).post("/login")).status).toBe(200);
    const sexto = await request(app).post("/login");
    expect(sexto.status).toBe(429);
    expect(sexto.headers["retry-after"]).toBe("60");
  });

  it("pasado el minuto vuelve a aceptar", async () => {
    const reloj = { t: 0 };
    const app = appCon(reloj);
    for (let i = 0; i < 5; i++) await request(app).post("/login");
    expect((await request(app).post("/login")).status).toBe(429);
    reloj.t = 60_001;
    expect((await request(app).post("/login")).status).toBe(200);
  });
});
