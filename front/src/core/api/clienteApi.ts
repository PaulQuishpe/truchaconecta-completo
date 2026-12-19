/**
 * CLIENTE HTTP COMPARTIDO
 * Único lugar de la app que habla HTTP: envía y recibe JSON (o un formulario con archivos),
 * añade el token y convierte los fallos en ErrorApi.
 *
 * FLUJO DE SEGURIDAD (JWT, semana 6):
 *  1. Cada petición privada lleva Authorization: Bearer <access>.
 *  2. Si el servidor responde 401 (access vencido), se pide UN access nuevo con el refresh
 *     y se REPITE la petición una sola vez.
 *  3. Si la renovación también falla, la sesión terminó: se avisa y la app vuelve al login.
 */
import { almacenSeguro } from "./almacenSeguro";
import { GestorSesion } from "./gestorSesion";
import { despertar, esperaMaxima, marcarDespierto } from "./servidor";
import type { Tokens } from "./tokens";

const ESPERA_MAXIMA_MS = 15000;
/** Subir una foto por Wi-Fi puede tardar más que una petición normal. */
const ESPERA_ARCHIVOS_MS = 60000;

/**
 * En el COMPUTADOR (navegador en http://localhost:8081) el servidor está en la misma máquina:
 * se usa http://localhost:8000/api y no hace falta saber la IP. En el celular se usa el .env.
 */
export function urlApiEnNavegador(ubicacion: { hostname: string; protocol: string } | undefined): string | null {
  if (!ubicacion) return null;
  if (ubicacion.hostname !== "localhost" && ubicacion.hostname !== "127.0.0.1") return null;
  return `${ubicacion.protocol}//localhost:8000/api`;
}

/** Expo solo expone al código las variables que empiezan con EXPO_PUBLIC_. */
export function obtenerUrlApi(): string {
  const local = urlApiEnNavegador(typeof window !== "undefined" && window.location ? window.location : undefined);
  if (local) return local;
  const url = process.env.EXPO_PUBLIC_API_URL;
  if (!url) {
    throw new ErrorApi(
      "Falta EXPO_PUBLIC_API_URL. Agrégala al archivo .env (copia .env.example) y reinicia con: npx expo start -c",
      0,
    );
  }
  return url.replace(/\/+$/, "");
}

/** Error de la API: lleva el código HTTP y, si el servidor los envía, los mensajes por campo. */
export class ErrorApi extends Error {
  constructor(
    mensaje: string,
    public readonly estado: number,
    public readonly campos: Record<string, string> = {},
  ) {
    super(mensaje);
    this.name = "ErrorApi";
  }
}

type Metodo = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

export interface OpcionesPeticion {
  /** true = no enviar token ni intentar renovar (login, registro, refrescar). */
  publica?: boolean;
  /** Semana 7: datos con archivos (multipart/form-data), por ejemplo la foto del lote. */
  formulario?: FormData;
  /** true = el cuerpo lleva un archivo en base64 (foto, comprobante, documento): espera más tiempo. */
  archivos?: boolean;
  /** Uso interno: marca el segundo intento tras renovar el token. */
  reintento?: boolean;
  /** Uso interno: segundo intento tras esperar a que el servidor despierte. */
  reintentoDespertar?: boolean;
}

/** Pide al servidor un par nuevo de tokens (rotación del refresh). */
async function renovarRemoto(refresh: string): Promise<Tokens> {
  const r = await peticion<{ access: string; refresh: string }>("POST", "/auth/token/refrescar/", { refresh }, { publica: true });
  return { access: r.access, refresh: r.refresh ?? refresh };
}

/**
 * Lee el error que envió el servidor. Django REST Framework responde de dos formas:
 *   { "detail": "Mensaje general" }                    -> 401, 403, 404, 409, 503
 *   { "campo": ["mensaje 1", "mensaje 2"], ... }       -> 400 de validación (por casilla)
 * (También se acepta el formato anterior { error, campos } del backend Express.)
 */
export function leerError(datos: unknown, estado: number): { mensaje: string; campos: Record<string, string> } {
  const campos: Record<string, string> = {};
  let mensaje = "";
  if (datos && typeof datos === "object" && !Array.isArray(datos)) {
    const d = datos as Record<string, unknown>;
    for (const [clave, valor] of Object.entries(d)) {
      if (["detail", "error", "code", "messages", "campos"].includes(clave)) continue;
      if (Array.isArray(valor)) campos[clave] = valor.map(String).join(" ");
      else if (typeof valor === "string") campos[clave] = valor;
    }
    if (d.campos && typeof d.campos === "object") Object.assign(campos, d.campos as Record<string, string>);
    if (campos.non_field_errors) {
      mensaje = campos.non_field_errors;
      delete campos.non_field_errors;
    }
    mensaje = String(d.detail ?? d.error ?? (mensaje || Object.values(campos)[0] || ""));
  } else if (Array.isArray(datos) && datos.length > 0) {
    mensaje = datos.map(String).join(" ");
  }
  if (!mensaje) {
    mensaje =
      estado === 429
        ? "Demasiados intentos. Espera un minuto e inténtalo de nuevo."
        : estado >= 500
          ? "El servidor tuvo un problema. Inténtalo en unos segundos."
          : `Error ${estado}`;
  }
  return { mensaje, campos };
}

let gestor = new GestorSesion(almacenSeguro, renovarRemoto);

/** Solo para pruebas: reemplaza el gestor por uno con un almacén falso. */
export function usarGestorSesion(nuevo: GestorSesion) {
  gestor = nuevo;
}
export const gestorSesion = () => gestor;

// --- Funciones que usa el módulo de cuentas ---
export const guardarSesion = (tokens: Tokens) => gestor.iniciar(tokens);
/** Compatibilidad con la entrega anterior (solo access). */
export const guardarToken = (token: string) => gestor.iniciar({ access: token, refresh: null });
export const borrarToken = () => gestor.cerrar();
export const obtenerRefresh = () => gestor.obtenerRefresh();
export const alExpirarSesion = (oyente: () => void) => gestor.alExpirar(oyente);

export async function peticion<T>(metodo: Metodo, ruta: string, cuerpo?: unknown, opciones: OpcionesPeticion = {}): Promise<T> {
  const url = `${obtenerUrlApi()}${ruta}`;
  const token = opciones.publica ? null : await gestor.obtenerAcceso();
  const cancelador = new AbortController();
  // Si el servidor en la nube está "dormido", se le da hasta 90 s para despertar.
  const temporizador = setTimeout(() => cancelador.abort(), esperaMaxima(opciones.formulario || opciones.archivos ? ESPERA_ARCHIVOS_MS : ESPERA_MAXIMA_MS));

  const cabeceras: Record<string, string> = { Accept: "application/json" };
  // Con FormData NO se escribe Content-Type: fetch lo calcula y agrega el separador (boundary).
  if (!opciones.formulario) cabeceras["Content-Type"] = "application/json";
  if (token) cabeceras.Authorization = `Bearer ${token}`;

  let respuesta: Response;
  try {
    respuesta = await fetch(url, {
      method: metodo,
      headers: cabeceras,
      body: opciones.formulario ?? (cuerpo === undefined ? undefined : JSON.stringify(cuerpo)),
      signal: cancelador.signal,
    });
  } catch {
    throw new ErrorApi("No se pudo conectar con el servidor. Revisa tu conexión a internet e inténtalo de nuevo.", 0);
  } finally {
    clearTimeout(temporizador);
  }

  // Render, mientras despierta, puede responder su página de espera (HTML) en vez de JSON:
  // se espera a que despierte y se repite UNA vez.
  const tipo = respuesta.headers?.get?.("content-type") ?? "";
  if (tipo.includes("text/html") && !opciones.reintentoDespertar) {
    if (await despertar(obtenerUrlApi())) return peticion<T>(metodo, ruta, cuerpo, { ...opciones, reintentoDespertar: true });
  }
  if (respuesta.status < 500) marcarDespierto();

  // 401 en una petición privada: el access venció. Se renueva UNA vez y se repite.
  if (respuesta.status === 401 && !opciones.publica && !opciones.reintento && token) {
    if (await gestor.renovar()) {
      return peticion<T>(metodo, ruta, cuerpo, { ...opciones, reintento: true });
    }
    await gestor.expirar();
    throw new ErrorApi("Tu sesión expiró. Inicia sesión de nuevo.", 401);
  }

  if (respuesta.status === 204) return undefined as T;
  const datos = await respuesta.json().catch(() => null);
  if (!respuesta.ok) {
    const { mensaje, campos } = leerError(datos, respuesta.status);
    throw new ErrorApi(mensaje, respuesta.status, campos);
  }
  return datos as T;
}
