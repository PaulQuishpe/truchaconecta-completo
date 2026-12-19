/**
 * CONTRATOS DE LOS PERIFÉRICOS (semana 7)
 *
 * TEORÍA — Un periférico es hardware del teléfono que la app puede usar: GPS, cámara,
 * acelerómetro, motor de vibración, lector de huella. El sistema operativo lo protege:
 * antes de usarlo hay que PEDIR PERMISO al usuario.
 *
 * Las pantallas y los servicios conocen SOLO estos contratos, nunca la librería de Expo:
 *  - D: lo importante depende de abstracciones, no de expo-location ni expo-camera.
 *  - I: cada contrato hace UNA cosa (ubicación, fotos, vibración...).
 *  - L: en las pruebas se usa un proveedor falso y el servicio funciona igual.
 *  - O: para cambiar de librería se escribe otro adaptador; servicios y pantallas no cambian.
 *
 * Este archivo NO importa ninguna librería: es TypeScript puro.
 */

/** Resultado de pedir un permiso. */
export type EstadoPermiso =
  | "concedido" // El usuario aceptó.
  | "denegado" // Rechazó esta vez; se puede volver a preguntar.
  | "bloqueado"; // Eligió "No volver a preguntar": solo se arregla en Ajustes del teléfono.

export interface PuntoGps {
  latitud: number;
  longitud: number;
}

/** CONTRATO 1 — GPS. */
export interface ProveedorUbicacion {
  pedirPermiso(): Promise<EstadoPermiso>;
  leerPosicion(): Promise<PuntoGps>;
}

/** Foto elegida, lista para enviarse al servidor. */
export interface FotoElegida {
  uri: string; // file://... en el teléfono
  nombre: string; // "foto.jpg"
  tipo: string; // "image/jpeg"
  bytes?: number; // algunos sistemas no lo informan
  base64?: string; // contenido de la imagen en texto (así se envía al servidor)
}

/** CONTRATO 2 — Cámara y galería. Devuelven null si el usuario cancela. */
export interface ProveedorFotos {
  pedirPermisoCamara(): Promise<EstadoPermiso>;
  tomarFoto(): Promise<FotoElegida | null>;
  elegirDeGaleria(): Promise<FotoElegida | null>;
}

/** CONTRATO 3 — Vibración háptica (respuesta física a una acción). */
export interface ProveedorHaptico {
  toque(): Promise<void>;
  exito(): Promise<void>;
  error(): Promise<void>;
}

/** CONTRATO 4 — Huella digital o reconocimiento facial. */
export interface ProveedorBiometria {
  /** true si el teléfono tiene lector Y hay al menos una huella o rostro registrado. */
  disponible(): Promise<boolean>;
  autenticar(motivo: string): Promise<boolean>;
}

export interface AvisoLocal {
  titulo: string;
  cuerpo: string;
  segundos: number; // 0 = inmediato
}

/** CONTRATO 5 — Notificaciones locales (las crea la propia app, sin servidor). */
export interface ProveedorNotificaciones {
  pedirPermiso(): Promise<boolean>;
  programar(aviso: AvisoLocal): Promise<void>;
}

/** Lectura del acelerómetro en unidades "g" (1 g = gravedad terrestre). */
export interface MuestraMovimiento {
  x: number;
  y: number;
  z: number;
}

/** CONTRATO 6 — Acelerómetro. Devuelve la función que detiene la escucha. */
export interface ProveedorMovimiento {
  escuchar(alMedir: (muestra: MuestraMovimiento) => void): () => void;
}

export interface MensajeCompartido {
  titulo: string;
  texto: string;
}

/** CONTRATO 7 — Menú "Compartir" del sistema. true si el usuario compartió. */
export interface Compartidor {
  compartir(mensaje: MensajeCompartido): Promise<boolean>;
}
