/** Pruebas de la LÓGICA PURA de periféricos (sin cámara, GPS ni red). */
import { crearDetectorSacudida, magnitud } from "../domain/logica/detectorSacudida";
import { enlaceMapa, mensajeDeReserva, mensajeDeVenta } from "../domain/logica/formatoCompartir";
import { enlaceDeVenta, interpretarCodigo } from "../domain/logica/interpretarCodigo";
import { FOTO_MAX_BYTES, validarFoto } from "../domain/logica/validarFoto";

const ID = "3f2b8c1e-5a4d-4e6f-9a1b-0c2d3e4f5a6b";

describe("interpretarCodigo", () => {
  it("reconoce el enlace de una venta (y el formato anterior de lote)", () => {
    expect(interpretarCodigo(`truchaconecta://lote/${ID}`)).toEqual({ tipo: "venta", id: ID });
  });
  it("acepta también el esquema de app.json", () => {
    expect(interpretarCodigo(`truchaconectaintegrador://lote/${ID}/`)).toEqual({ tipo: "venta", id: ID });
  });
  it("acepta un UUID suelto (en mayúsculas lo normaliza)", () => {
    expect(interpretarCodigo(`  ${ID.toUpperCase()} `)).toEqual({ tipo: "venta", id: ID });
  });
  it("un código de barras (EAN-13) se usa como búsqueda", () => {
    expect(interpretarCodigo("7861001234567")).toEqual({ tipo: "busqueda", texto: "7861001234567" });
  });
  it("un enlace con id inválido NO abre una venta", () => {
    expect(interpretarCodigo("truchaconecta://lote/123").tipo).toBe("busqueda");
  });
  it("texto vacío no hace nada", () => {
    expect(interpretarCodigo("   ")).toEqual({ tipo: "vacio" });
  });
  it("enlaceDeVenta e interpretarCodigo son inversos", () => {
    expect(interpretarCodigo(enlaceDeVenta(ID))).toEqual({ tipo: "venta", id: ID });
  });
});

describe("detector de sacudida", () => {
  it("en reposo (1 g) no hay sacudida", () => {
    expect(magnitud({ x: 0, y: 0, z: 1 })).toBeCloseTo(1);
    expect(crearDetectorSacudida()({ x: 0, y: 0, z: 1 })).toBe(false);
  });
  it("detecta una sacudida fuerte", () => {
    expect(crearDetectorSacudida()({ x: 2, y: 1.5, z: 1 })).toBe(true);
  });
  it("ignora sacudidas durante el enfriamiento y vuelve a detectar después", () => {
    let reloj = 0;
    const hubo = crearDetectorSacudida({ ahora: () => reloj, enfriamientoMs: 1000 });
    const fuerte = { x: 3, y: 0, z: 0 };
    expect(hubo(fuerte)).toBe(true);
    reloj = 500;
    expect(hubo(fuerte)).toBe(false);
    reloj = 1500;
    expect(hubo(fuerte)).toBe(true);
  });
  it("con umbral de 3 g, una sacudida de 2.5 g no cuenta", () => {
    expect(crearDetectorSacudida({ umbral: 3 })({ x: 2.5, y: 0, z: 0 })).toBe(false);
  });
});

describe("validarFoto", () => {
  const foto = { uri: "file://a.jpg", nombre: "a.jpg", tipo: "image/jpeg", bytes: 1000 };
  it("acepta JPG pequeño", () => expect(validarFoto(foto)).toBeNull());
  it("acepta PNG", () => expect(validarFoto({ ...foto, tipo: "image/png" })).toBeNull());
  it("rechaza GIF", () => expect(validarFoto({ ...foto, tipo: "image/gif" })).toMatch(/JPG o PNG/));
  it("rechaza fotos de más de 2 MB", () => expect(validarFoto({ ...foto, bytes: FOTO_MAX_BYTES + 1 })).toMatch(/2 MB/));
  it("si el sistema no informa el peso, no la rechaza (decide el servidor)", () => {
    expect(validarFoto({ ...foto, bytes: undefined })).toBeNull();
  });
});

describe("mensajes para compartir", () => {
  it("la venta incluye código, disponibilidad y el enlace para el escáner", () => {
    const m = mensajeDeVenta({ id: ID, codigo: "LOTE-1", talla: "3-5 cm", disponible: 5000, precioUnitario: 0.15, fechaEntrega: "2027-02-01" });
    expect(m.titulo).toBe("LOTE-1");
    expect(m.texto).toContain(`truchaconecta://venta/${ID}`);
  });
  it("la reserva con GPS incluye el enlace a Google Maps", () => {
    const m = mensajeDeReserva({ loteCodigo: "LOTE-1", cantidad: 5000, ubicacionEntrega: "Papallacta", latitud: -0.22, longitud: -78.51 });
    expect(m.texto).toContain("https://www.google.com/maps?q=-0.22,-78.51");
  });
  it("la reserva sin GPS no inventa un enlace", () => {
    const m = mensajeDeReserva({ loteCodigo: "LOTE-1", cantidad: 1, ubicacionEntrega: "Papallacta", latitud: null, longitud: null });
    expect(m.texto).not.toContain("maps");
    expect(enlaceMapa(1, 2)).toBe("https://www.google.com/maps?q=1,2");
  });
});
