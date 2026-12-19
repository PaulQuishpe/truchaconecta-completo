/**
 * ¿ESTÁ DESPIERTO EL SERVIDOR?
 *
 * En la nube gratuita (Render) el servidor "se duerme" tras 15 minutos sin uso y tarda cerca de
 * un minuto en despertar. Para que la persona no vea un error:
 *  - Al abrir la app se llama a /salud/ (despertar) y se muestra «Conectando con el servidor…».
 *  - Mientras no responda, las peticiones esperan hasta 90 s en lugar de 15 s.
 * En la red local (Docker en el PC) responde al instante y nadie nota nada.
 */
type Estado = "desconocido" | "despertando" | "despierto" | "sin_conexion";
type Oyente = (estado: Estado) => void;

const ESPERA_DESPERTAR_MS = 90_000;

let estado: Estado = "desconocido";
const oyentes = new Set<Oyente>();
let enCurso: Promise<boolean> | null = null;

function cambiar(nuevo: Estado) {
  if (estado === nuevo) return;
  estado = nuevo;
  oyentes.forEach((o) => o(nuevo));
}

export const estadoServidor = () => estado;

export function alCambiarServidor(oyente: Oyente): () => void {
  oyentes.add(oyente);
  return () => oyentes.delete(oyente);
}

/** Una respuesta llegó bien: el servidor está despierto. */
export function marcarDespierto() {
  cambiar("despierto");
}

/** Tiempo máximo de espera de una petición según si el servidor ya respondió alguna vez. */
export function esperaMaxima(normalMs: number): number {
  return estado === "despierto" ? normalMs : Math.max(normalMs, ESPERA_DESPERTAR_MS);
}

/**
 * Llama a /salud/ hasta que responda JSON (máximo 90 s). Mientras Render despierta puede
 * devolver su página de espera (HTML): eso cuenta como "todavía no".
 */
export function despertar(urlApi: string, espera = (ms: number) => new Promise((r) => setTimeout(r, ms)), ahora = () => Date.now()): Promise<boolean> {
  if (estado === "despierto") return Promise.resolve(true);
  if (enCurso) return enCurso;
  cambiar("despertando");
  const limite = ahora() + ESPERA_DESPERTAR_MS;
  enCurso = (async () => {
    while (ahora() < limite) {
      try {
        const cancelador = new AbortController();
        const t = setTimeout(() => cancelador.abort(), Math.max(1000, limite - ahora()));
        const r = await fetch(`${urlApi}/salud/`, { headers: { Accept: "application/json" }, signal: cancelador.signal });
        clearTimeout(t);
        const tipo = r.headers.get("content-type") ?? "";
        if (r.ok && tipo.includes("application/json")) {
          cambiar("despierto");
          return true;
        }
      } catch {
        // sin respuesta todavía: se vuelve a intentar
      }
      await espera(4000);
    }
    cambiar("sin_conexion");
    return false;
  })().finally(() => {
    enCurso = null;
  });
  return enCurso;
}

/** Solo para pruebas. */
export function reiniciarEstadoServidor() {
  estado = "desconocido";
  enCurso = null;
  oyentes.clear();
}
