/**
 * GESTOR DE SESIÓN (TypeScript puro, sin React: se prueba sin pantalla)
 *
 * Guarda los tokens en memoria (para leerlos rápido en cada petición) y en el almacén
 * seguro (para recordar la sesión al reabrir la app).
 *
 * SINGLE-FLIGHT: si 5 peticiones reciben 401 a la vez, solo UNA llama a /auth/token/refrescar
 * y las otras 4 esperan ese mismo resultado. Es obligatorio porque el refresh ROTA: si se
 * usara dos veces, el servidor rechazaría el segundo uso y cerraría la sesión.
 */
import type { AlmacenTokens, Tokens } from "./tokens";

/** Función que pide al servidor un par nuevo. Se inyecta desde fuera (principio D). */
export type RenovarRemoto = (refresh: string) => Promise<Tokens>;

export class GestorSesion {
  private tokens: Tokens | null = null;
  private cargado = false;
  private renovacionEnCurso: Promise<boolean> | null = null;
  private oyentesExpiracion = new Set<() => void>();

  constructor(
    private readonly almacen: AlmacenTokens,
    private readonly renovarRemoto: RenovarRemoto,
  ) {}

  /** Lee el almacén una sola vez (al abrir la app). */
  private async asegurarCargado(): Promise<void> {
    if (this.cargado) return;
    this.tokens = await this.almacen.leer();
    this.cargado = true;
  }

  async obtenerAcceso(): Promise<string | null> {
    await this.asegurarCargado();
    return this.tokens?.access ?? null;
  }

  async obtenerRefresh(): Promise<string | null> {
    await this.asegurarCargado();
    return this.tokens?.refresh ?? null;
  }

  /** Después de un login o registro correcto. */
  async iniciar(tokens: Tokens): Promise<void> {
    this.tokens = tokens;
    this.cargado = true;
    await this.almacen.guardar(tokens);
  }

  /** Cierra la sesión: borra los tokens de memoria y del almacén seguro. */
  async cerrar(): Promise<void> {
    this.tokens = null;
    this.cargado = true;
    await this.almacen.borrar();
  }

  /** Renueva el access con el refresh. Varias llamadas simultáneas comparten UNA petición. */
  renovar(): Promise<boolean> {
    if (!this.renovacionEnCurso) {
      this.renovacionEnCurso = this.ejecutarRenovacion().finally(() => {
        this.renovacionEnCurso = null;
      });
    }
    return this.renovacionEnCurso;
  }

  /** La sesión ya no se puede recuperar: se borra y se avisa (la app vuelve al login). */
  async expirar(): Promise<void> {
    await this.cerrar();
    this.oyentesExpiracion.forEach((oyente) => oyente());
  }

  /** Permite que React se entere cuando la sesión expira. Devuelve la función para dejar de escuchar. */
  alExpirar(oyente: () => void): () => void {
    this.oyentesExpiracion.add(oyente);
    return () => this.oyentesExpiracion.delete(oyente);
  }

  private async ejecutarRenovacion(): Promise<boolean> {
    await this.asegurarCargado();
    const refresh = this.tokens?.refresh;
    if (!refresh) return false;
    try {
      const nuevos = await this.renovarRemoto(refresh);
      // Con la rotación, el servidor devuelve también un refresh nuevo.
      await this.iniciar({ access: nuevos.access, refresh: nuevos.refresh ?? refresh });
      return true;
    } catch {
      return false;
    }
  }
}
