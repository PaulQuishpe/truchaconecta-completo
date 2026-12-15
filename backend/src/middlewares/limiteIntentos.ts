import type { NextFunction, Request, RequestHandler, Response } from "express";

/**
 * Semana 6 · LÍMITE DE INTENTOS (throttling)
 *
 * Frena a quien prueba contraseñas a ciegas: cuenta las peticiones de cada IP en una ventana
 * de tiempo; al pasarse responde 429 "Demasiados intentos". Se guarda en memoria (suficiente
 * para un solo servidor; con varios servidores se usaría Redis).
 *
 * "ahora" se inyecta para que las pruebas controlen el reloj sin esperar un minuto real.
 */
export function limiteIntentos({
  maximo,
  ventanaMs = 60_000,
  ahora = Date.now,
}: {
  maximo: number;
  ventanaMs?: number;
  ahora?: () => number;
}): RequestHandler {
  const registros = new Map<string, number[]>();

  return (req: Request, res: Response, next: NextFunction) => {
    const ip = req.ip ?? req.socket.remoteAddress ?? "desconocida";
    const instante = ahora();
    // Solo se conservan los intentos que siguen dentro de la ventana.
    const recientes = (registros.get(ip) ?? []).filter((t) => instante - t < ventanaMs);

    if (recientes.length >= maximo) {
      const esperar = Math.ceil((ventanaMs - (instante - recientes[0])) / 1000);
      registros.set(ip, recientes);
      res.setHeader("Retry-After", String(esperar));
      return res.status(429).json({ error: `Demasiados intentos. Espera ${esperar} s e inténtalo de nuevo.` });
    }

    recientes.push(instante);
    registros.set(ip, recientes);
    next();
  };
}
