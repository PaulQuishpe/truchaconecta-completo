import AsyncStorage from "@react-native-async-storage/async-storage";

// Expo solo expone al código las variables que empiezan con EXPO_PUBLIC_.
const API_URL = process.env.EXPO_PUBLIC_API_URL;
if (!API_URL) {
  throw new Error(
    "Falta EXPO_PUBLIC_API_URL. Agrégala al archivo .env (copia .env.example) y reinicia con: npx expo start -c",
  );
}

const CLAVE_TOKEN = "token";

/** Error de la API: lleva el código HTTP para distinguir 401, 404, etc. */
export class ErrorApi extends Error {
  constructor(
    mensaje: string,
    public readonly estado: number,
  ) {
    super(mensaje);
  }
}

export const guardarToken = (token: string) => AsyncStorage.setItem(CLAVE_TOKEN, token);
export const borrarToken = () => AsyncStorage.removeItem(CLAVE_TOKEN);

type Metodo = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

/** Único lugar de la app que habla HTTP: envía y recibe JSON con el token de sesión. */
export async function peticion<T>(metodo: Metodo, ruta: string, cuerpo?: unknown): Promise<T> {
  const token = await AsyncStorage.getItem(CLAVE_TOKEN);
  const cancelador = new AbortController();
  const temporizador = setTimeout(() => cancelador.abort(), 15000);

  let respuesta: Response;
  try {
    respuesta = await fetch(`${API_URL}${ruta}`, {
      method: metodo,
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo),
      signal: cancelador.signal,
    });
  } catch {
    throw new ErrorApi(
      "No se pudo conectar con el servidor. Revisa que esté encendido y que el celular esté en la misma red.",
      0,
    );
  } finally {
    clearTimeout(temporizador);
  }

  if (respuesta.status === 204) return undefined as T;
  const datos = await respuesta.json().catch(() => null);
  if (!respuesta.ok) throw new ErrorApi(datos?.error ?? `Error ${respuesta.status}`, respuesta.status);
  return datos as T;
}
