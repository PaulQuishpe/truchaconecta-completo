/**
 * Pruebas de los SERVICIOS con proveedores FALSOS (principios L y D):
 * el servicio no sabe que no hay teléfono, y así se prueban los tres estados del permiso.
 */
import { ServicioBiometria } from "../application/servicios/ServicioBiometria";
import { ServicioFotos } from "../application/servicios/ServicioFotos";
import { ServicioMovimiento } from "../application/servicios/ServicioMovimiento";
import { ServicioNotificaciones } from "../application/servicios/ServicioNotificaciones";
import { ServicioUbicacion } from "../application/servicios/ServicioUbicacion";
import { ErrorPeriferico } from "../domain/errores";
import type { EstadoPermiso, FotoElegida, MuestraMovimiento, ProveedorFotos, ProveedorUbicacion } from "../domain/ports";

/** GPS falso que siempre está en Quito. */
const gpsEnQuito = (permiso: EstadoPermiso, falla = false): ProveedorUbicacion => ({
  pedirPermiso: async () => permiso,
  leerPosicion: async () => {
    if (falla) throw new Error("GPS apagado");
    return { latitud: -0.2201641234, longitud: -78.5123274567 };
  },
});

describe("ServicioUbicacion", () => {
  it("con permiso devuelve la posición redondeada a 6 decimales", async () => {
    await expect(new ServicioUbicacion(gpsEnQuito("concedido")).obtenerPosicionActual()).resolves.toEqual({ latitud: -0.220164, longitud: -78.512327 });
  });
  it("permiso denegado: mensaje claro y SIN ir a Ajustes", async () => {
    const error = await new ServicioUbicacion(gpsEnQuito("denegado")).obtenerPosicionActual().catch((e) => e);
    expect(error).toBeInstanceOf(ErrorPeriferico);
    expect(error.irAjustes).toBe(false);
  });
  it("permiso bloqueado: el mensaje indica ir a Ajustes", async () => {
    const error = await new ServicioUbicacion(gpsEnQuito("bloqueado")).obtenerPosicionActual().catch((e) => e);
    expect(error.message).toMatch(/Ajustes/);
    expect(error.irAjustes).toBe(true);
  });
  it("GPS apagado: mensaje en español en vez de un error técnico", async () => {
    await expect(new ServicioUbicacion(gpsEnQuito("concedido", true)).obtenerPosicionActual()).rejects.toThrow(/ubicación esté encendida/);
  });
});

describe("ServicioFotos", () => {
  const foto: FotoElegida = { uri: "file://f.jpg", nombre: "f.jpg", tipo: "image/jpeg", bytes: 500 };
  const proveedor = (permiso: EstadoPermiso, elegida: FotoElegida | null = foto): ProveedorFotos => ({
    pedirPermisoCamara: async () => permiso,
    tomarFoto: async () => elegida,
    elegirDeGaleria: async () => elegida,
  });

  it("cámara con permiso devuelve la foto", async () => {
    await expect(new ServicioFotos(proveedor("concedido")).elegir("camara")).resolves.toEqual(foto);
  });
  it("si el usuario cancela devuelve null (no es un error)", async () => {
    await expect(new ServicioFotos(proveedor("concedido", null)).elegir("galeria")).resolves.toBeNull();
  });
  it("la galería no pide permiso de cámara aunque esté bloqueado", async () => {
    await expect(new ServicioFotos(proveedor("bloqueado")).elegir("galeria")).resolves.toEqual(foto);
  });
  it("rechaza un GIF antes de enviarlo", async () => {
    await expect(new ServicioFotos(proveedor("concedido", { ...foto, tipo: "image/gif" })).elegir("galeria")).rejects.toThrow(/JPG o PNG/);
  });
});

describe("ServicioBiometria", () => {
  it("sin biometría registrada deja pasar ('omitido')", async () => {
    const s = new ServicioBiometria({ disponible: async () => false, autenticar: async () => false });
    await expect(s.desbloquear()).resolves.toBe("omitido");
  });
  it("huella correcta -> 'autenticado'; cancelar -> 'rechazado'", async () => {
    await expect(new ServicioBiometria({ disponible: async () => true, autenticar: async () => true }).desbloquear()).resolves.toBe("autenticado");
    await expect(new ServicioBiometria({ disponible: async () => true, autenticar: async () => false }).desbloquear()).resolves.toBe("rechazado");
  });
});

describe("ServicioNotificaciones", () => {
  it("una falla al notificar devuelve false y nunca lanza error", async () => {
    const s = new ServicioNotificaciones({ pedirPermiso: async () => true, programar: async () => { throw new Error("sin canal"); } });
    await expect(s.avisar("Lote creado", "LOTE-1")).resolves.toBe(false);
  });
  it("sin permiso no programa nada", async () => {
    const programar = jest.fn();
    await new ServicioNotificaciones({ pedirPermiso: async () => false, programar }).avisar("x", "y");
    expect(programar).not.toHaveBeenCalled();
  });
});

describe("ServicioMovimiento", () => {
  it("llama a la acción solo con sacudidas y devuelve la función que apaga el sensor", () => {
    let enviar: (m: MuestraMovimiento) => void = () => undefined;
    const apagar = jest.fn();
    const servicio = new ServicioMovimiento({ escuchar: (f) => ((enviar = f), apagar) });
    const accion = jest.fn();
    const detener = servicio.alSacudir(accion);
    enviar({ x: 0, y: 0, z: 1 });
    enviar({ x: 3, y: 0, z: 0 });
    expect(accion).toHaveBeenCalledTimes(1);
    detener();
    expect(apagar).toHaveBeenCalled();
  });
});
