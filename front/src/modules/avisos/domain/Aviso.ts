/** Avisos que recibe el criadero (también llegan como notificación push al celular). */
export type TipoAviso = "nueva_venta" | "confirmar" | "reserva";

export interface Aviso {
  id: number;
  tipo: TipoAviso;
  titulo: string;
  cuerpo: string;
  loteId: string | null;
  leido: boolean;
  creadoEn: string;
}

export interface BandejaAvisos {
  noLeidos: number;
  avisos: Aviso[];
}

export interface AvisoRepository {
  bandeja(): Promise<BandejaAvisos>;
  marcarLeido(id: number): Promise<void>;
  marcarTodos(): Promise<void>;
  registrarCelular(token: string): Promise<void>;
  olvidarCelular(token: string): Promise<void>;
}

/** Quién entrega el token del celular para notificaciones push (Expo). null si no se puede. */
export interface ProveedorTokenPush {
  obtenerToken(): Promise<string | null>;
}

/** Agrupa los avisos en "Hoy", "Esta semana" y "Antes" (TypeScript puro). */
export function agruparAvisos(avisos: Aviso[], ahora: Date = new Date()): { titulo: string; avisos: Aviso[] }[] {
  const inicioHoy = new Date(ahora.getFullYear(), ahora.getMonth(), ahora.getDate()).getTime();
  const grupos: Record<string, Aviso[]> = { Hoy: [], "Esta semana": [], Antes: [] };
  for (const a of avisos) {
    const t = new Date(a.creadoEn).getTime();
    if (t >= inicioHoy) grupos.Hoy.push(a);
    else if (t >= inicioHoy - 6 * 86400000) grupos["Esta semana"].push(a);
    else grupos.Antes.push(a);
  }
  return Object.entries(grupos)
    .filter(([, lista]) => lista.length > 0)
    .map(([titulo, lista]) => ({ titulo, avisos: lista }));
}
