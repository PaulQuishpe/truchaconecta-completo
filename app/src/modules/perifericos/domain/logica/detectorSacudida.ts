/**
 * LÓGICA PURA: detectar que el usuario SACUDE el teléfono.
 *
 * TEORÍA — El acelerómetro mide la aceleración en x, y, z en unidades "g".
 * Quieto sobre la mesa solo mide la gravedad: magnitud ≈ 1 g. Al sacudirlo sube a 2 g o más.
 * Magnitud = √(x² + y² + z²): la fuerza total, sin importar cómo esté orientado el teléfono.
 *
 * Se usa un ENFRIAMIENTO: tras detectar una sacudida se ignoran las siguientes durante 1 s,
 * para que un solo movimiento no dispare diez recargas.
 */
import type { MuestraMovimiento } from "../ports";

export function magnitud({ x, y, z }: MuestraMovimiento): number {
  return Math.sqrt(x * x + y * y + z * z);
}

export interface OpcionesSacudida {
  umbral?: number; // g mínimos para considerarlo sacudida
  enfriamientoMs?: number;
  ahora?: () => number; // reloj inyectable para las pruebas
}

/** Devuelve una función que recibe mediciones y responde true SOLO ante una sacudida nueva. */
export function crearDetectorSacudida({ umbral = 2.3, enfriamientoMs = 1000, ahora = Date.now }: OpcionesSacudida = {}) {
  let ultima = Number.NEGATIVE_INFINITY;
  return (muestra: MuestraMovimiento): boolean => {
    if (magnitud(muestra) < umbral) return false; // movimiento suave
    const instante = ahora();
    if (instante - ultima < enfriamientoMs) return false; // aún en enfriamiento
    ultima = instante;
    return true;
  };
}
