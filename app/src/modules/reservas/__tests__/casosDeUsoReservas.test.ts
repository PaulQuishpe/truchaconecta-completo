import { ActualizarReserva } from "../application/usecases/ActualizarReserva";
import { CrearReserva } from "../application/usecases/CrearReserva";
import { SubirComprobante } from "../application/usecases/SubirComprobante";
import type { Reserva } from "../domain/entities/Reserva";
import type { ComprobanteStorage } from "../domain/ports/ComprobanteStorage";
import type { ReservaRepository } from "../domain/ports/ReservaRepository";
import type { DatosReserva } from "../domain/rules/validarReserva";

class RepositorioEnMemoria implements ReservaRepository {
  reservas: Reserva[] = [];
  private contador = 0;

  private aReserva(id: string, usuarioId: string, d: DatosReserva, anterior?: Reserva): Reserva {
    return {
      id,
      usuarioId,
      loteId: d.loteId,
      cantidad: Number(d.cantidad),
      total: Number(d.cantidad) * 0.045,
      metodoPago: d.metodoPago,
      requiereFactura: d.requiereFactura,
      facturaNombre: d.facturaNombre,
      facturaIdentificacion: d.facturaIdentificacion,
      facturaEmail: d.facturaEmail,
      ubicacionEntrega: d.ubicacionEntrega,
      fechaEntregaEstimada: d.fechaEntregaEstimada || null,
      comprobantePath: anterior?.comprobantePath ?? null,
      estado: d.estado,
      loteCodigo: "LOTE-1",
      producto: "Ova",
      usuarioNombre: "Ana",
      negocio: "Criadero Ana",
    };
  }

  async obtenerTodas() {
    return this.reservas;
  }
  async obtenerPorId(id: string) {
    return this.reservas.find((r) => r.id === id) ?? null;
  }
  async crear(usuarioId: string, d: DatosReserva) {
    const r = this.aReserva(String(++this.contador), usuarioId, d);
    this.reservas.push(r);
    return r;
  }
  async actualizar(id: string, d: DatosReserva) {
    const actual = this.reservas.find((r) => r.id === id)!;
    const r = this.aReserva(id, actual.usuarioId, d, actual);
    this.reservas = this.reservas.map((x) => (x.id === id ? r : x));
    return r;
  }
  async actualizarComprobante(id: string, ruta: string) {
    this.reservas = this.reservas.map((r) => (r.id === id ? { ...r, comprobantePath: ruta } : r));
  }
  async eliminar(id: string) {
    this.reservas = this.reservas.filter((r) => r.id !== id);
  }
}

class AlmacenFalso implements ComprobanteStorage {
  async subir(usuarioId: string, reservaId: string) {
    return `${usuarioId}/${reservaId}.jpg`;
  }
  async obtenerUrl(ruta: string) {
    return `https://ejemplo.test/${ruta}`;
  }
}

const datosValidos: DatosReserva = {
  loteId: "lote-1",
  cantidad: "5000",
  metodoPago: "transferencia",
  ubicacionEntrega: "Cayambe, vía a Olmedo, criadero Ana",
  requiereFactura: false,
  facturaNombre: "",
  facturaIdentificacion: "",
  facturaEmail: "",
  fechaEntregaEstimada: "",
  estado: "pendiente",
};

describe("CrearReserva", () => {
  it("crea una reserva pendiente sin fecha de entrega", async () => {
    const repo = new RepositorioEnMemoria();
    const resultado = await new CrearReserva(repo).ejecutar("u1", { ...datosValidos, estado: "confirmada", fechaEntregaEstimada: "2026-12-20" }, false);
    expect(resultado.ok).toBe(true);
    expect(repo.reservas[0].estado).toBe("pendiente");
    expect(repo.reservas[0].fechaEntregaEstimada).toBeNull();
  });

  it("exige los datos de facturación cuando se pide factura", async () => {
    const repo = new RepositorioEnMemoria();
    const resultado = await new CrearReserva(repo).ejecutar(
      "u1",
      { ...datosValidos, requiereFactura: true, facturaIdentificacion: "123" },
      false,
    );
    expect(resultado.ok).toBe(false);
    if (!resultado.ok) {
      expect(Object.keys(resultado.errores).sort()).toEqual(["facturaEmail", "facturaIdentificacion", "facturaNombre"]);
    }
    expect(repo.reservas).toHaveLength(0);
  });

  it("acepta una factura con cédula de 10 dígitos y borra los datos si no la necesita", async () => {
    const repo = new RepositorioEnMemoria();
    await new CrearReserva(repo).ejecutar(
      "u1",
      { ...datosValidos, requiereFactura: true, facturaNombre: "Ana Pérez", facturaIdentificacion: "1712345678", facturaEmail: "ANA@correo.com" },
      false,
    );
    expect(repo.reservas[0].facturaEmail).toBe("ana@correo.com");
    await new CrearReserva(repo).ejecutar("u1", { ...datosValidos, facturaNombre: "Dato viejo" }, false);
    expect(repo.reservas[1].facturaNombre).toBe("");
  });

  it("rechaza una ubicación de entrega muy corta y una cantidad inválida", async () => {
    const repo = new RepositorioEnMemoria();
    const resultado = await new CrearReserva(repo).ejecutar("u1", { ...datosValidos, ubicacionEntrega: "Quito", cantidad: "-5" }, false);
    expect(resultado.ok).toBe(false);
    if (!resultado.ok) expect(Object.keys(resultado.errores).sort()).toEqual(["cantidad", "ubicacionEntrega"]);
  });
});

describe("ActualizarReserva", () => {
  it("no deja confirmar una transferencia sin comprobante", async () => {
    const repo = new RepositorioEnMemoria();
    const creada = await new CrearReserva(repo).ejecutar("u1", datosValidos, false);
    if (!creada.ok) throw new Error("No se pudo crear");
    const resultado = await new ActualizarReserva(repo).ejecutar(
      creada.reserva.id,
      { ...datosValidos, estado: "confirmada", fechaEntregaEstimada: "2026-12-20" },
      { esAdmin: true, tieneComprobante: false },
    );
    expect(resultado.ok).toBe(false);
    if (!resultado.ok) expect(Object.keys(resultado.errores)).toEqual(["comprobante"]);
  });

  it("el administrador confirma con comprobante y fija la fecha de entrega", async () => {
    const repo = new RepositorioEnMemoria();
    const creada = await new CrearReserva(repo).ejecutar("u1", datosValidos, true);
    if (!creada.ok) throw new Error("No se pudo crear");
    await new SubirComprobante(repo, new AlmacenFalso()).ejecutar(creada.reserva, "aGVsbG8=", "image/jpeg");
    const resultado = await new ActualizarReserva(repo).ejecutar(
      creada.reserva.id,
      { ...datosValidos, estado: "confirmada", fechaEntregaEstimada: "2026-12-20" },
      { esAdmin: true, tieneComprobante: true },
    );
    expect(resultado.ok).toBe(true);
    expect(repo.reservas[0].estado).toBe("confirmada");
    expect(repo.reservas[0].fechaEntregaEstimada).toBe("2026-12-20");
    expect(repo.reservas[0].comprobantePath).toBe("u1/1.jpg");
  });

  it("el negociante no puede confirmar ni fijar la fecha de entrega", async () => {
    const repo = new RepositorioEnMemoria();
    const creada = await new CrearReserva(repo).ejecutar("u1", datosValidos, false);
    if (!creada.ok) throw new Error("No se pudo crear");
    await new ActualizarReserva(repo).ejecutar(
      creada.reserva.id,
      { ...datosValidos, estado: "confirmada", fechaEntregaEstimada: "2026-12-20" },
      { esAdmin: false, tieneComprobante: false },
    );
    expect(repo.reservas[0].estado).toBe("pendiente");
    expect(repo.reservas[0].fechaEntregaEstimada).toBeNull();
  });
});

describe("SubirComprobante", () => {
  it("rechaza archivos que no son imágenes", async () => {
    const repo = new RepositorioEnMemoria();
    const creada = await new CrearReserva(repo).ejecutar("u1", datosValidos, false);
    if (!creada.ok) throw new Error("No se pudo crear");
    await expect(
      new SubirComprobante(repo, new AlmacenFalso()).ejecutar(creada.reserva, "aGVsbG8=", "application/pdf"),
    ).rejects.toThrow("JPG, PNG o WEBP");
  });
});
