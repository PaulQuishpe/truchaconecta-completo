/**
 * CIERRE POR INACTIVIDAD (guía de la entrega final, sección 4)
 *
 * TypeScript puro: no conoce React ni el teléfono, por eso se prueba con relojes falsos.
 * - Cada toque llama a reiniciar(): el conteo vuelve a cero.
 * - Si pasan "limiteMs" sin toques, se llama a alExpirar() UNA sola vez.
 * - Opcional: "avisoMs" antes de cerrar se llama a alAvisar() ("¿Sigues ahí?"), para que nadie
 *   pierda lo que estaba escribiendo. Cualquier toque cancela el aviso.
 * - Al volver de segundo plano se compara la hora real (el temporizador del sistema
 *   puede pausarse con la app en segundo plano): si ya pasó el límite, expira enseguida.
 */
export type Reloj = {
  ahora: () => number;
  programar: (fn: () => void, ms: number) => unknown;
  cancelar: (id: unknown) => void;
};

export const relojSistema: Reloj = {
  ahora: () => Date.now(),
  programar: (fn, ms) => setTimeout(fn, ms),
  cancelar: (id) => clearTimeout(id as ReturnType<typeof setTimeout>),
};

/** Minutos sin uso antes de cerrar la sesión. Se cambia con EXPO_PUBLIC_INACTIVIDAD_MIN en .env. */
export function minutosInactividad(valor: string | undefined = process.env.EXPO_PUBLIC_INACTIVIDAD_MIN): number {
  const n = Number(valor);
  return Number.isFinite(n) && n > 0 ? n : 1;
}

export type OpcionesAviso = { avisoMs: number; alAvisar: () => void };

export class TemporizadorInactividad {
  private ultimoUso: number;
  private id: unknown = null;
  private idAviso: unknown = null;
  private expirado = false;

  constructor(
    private readonly limiteMs: number,
    private readonly alExpirar: () => void,
    private readonly reloj: Reloj = relojSistema,
    private readonly aviso: OpcionesAviso | null = null,
  ) {
    this.ultimoUso = reloj.ahora();
  }

  /** Milisegundos que faltan para cerrar la sesión (para la cuenta regresiva del aviso). */
  restanteMs(): number {
    return Math.max(0, this.limiteMs - (this.reloj.ahora() - this.ultimoUso));
  }

  iniciar(): void {
    this.expirado = false;
    this.reiniciar();
  }

  /** La persona tocó la pantalla: el conteo empieza de nuevo. */
  reiniciar(): void {
    if (this.expirado) return;
    this.ultimoUso = this.reloj.ahora();
    this.cancelarPendiente();
    this.id = this.reloj.programar(() => this.expirar(), this.limiteMs);
    if (this.aviso && this.aviso.avisoMs < this.limiteMs) {
      const alAvisar = this.aviso.alAvisar;
      this.idAviso = this.reloj.programar(() => alAvisar(), this.limiteMs - this.aviso.avisoMs);
    }
  }

  /** La app volvió al frente: si estuvo fuera más del límite, la sesión se cierra ya. */
  alVolverAlFrente(): void {
    if (this.reloj.ahora() - this.ultimoUso >= this.limiteMs) this.expirar();
    else this.reiniciar();
  }

  detener(): void {
    this.cancelarPendiente();
  }

  private expirar(): void {
    if (this.expirado) return;
    this.expirado = true;
    this.cancelarPendiente();
    this.alExpirar();
  }

  private cancelarPendiente(): void {
    if (this.id !== null) this.reloj.cancelar(this.id);
    if (this.idAviso !== null) this.reloj.cancelar(this.idAviso);
    this.id = null;
    this.idAviso = null;
  }
}
