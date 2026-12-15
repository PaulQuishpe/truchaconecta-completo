import "dotenv/config";

function requerida(nombre: string): string {
  const valor = process.env[nombre];
  if (!valor) throw new Error(`Falta la variable ${nombre} en el archivo .env`);
  return valor;
}

/** "5/min" o "5" -> 5 intentos por minuto. */
function porMinuto(nombre: string, porDefecto: number): number {
  const valor = Number.parseInt(process.env[nombre] ?? "", 10);
  return Number.isFinite(valor) && valor > 0 ? valor : porDefecto;
}

export const env = {
  puerto: Number(process.env.PORT) || 3000,
  databaseUrl: requerida("DATABASE_URL"),
  jwtSecret: requerida("JWT_SECRET"),
  dbSsl: (process.env.DB_SSL ?? "true") === "true",
  carpetaComprobantes: process.env.UPLOADS_DIR ?? "uploads",
  // --- Semana 6 ---
  /** Vida del token de acceso (se envía en cada petición). */
  accesoMinutos: Number(process.env.ACCESS_MINUTOS) || 15,
  /** Vida del refresh (solo sirve para pedir un acceso nuevo). */
  refreshDias: Number(process.env.REFRESH_DIAS) || 7,
  /** Límite de intentos por minuto y por IP; al pasarse la API responde 429. */
  limiteLogin: porMinuto("THROTTLE_LOGIN", 5),
  limiteRegistro: porMinuto("THROTTLE_REGISTRO", 10),
  // --- Semana 7 ---
  /** Carpeta de las fotos de los lotes; se publica en /media/. */
  carpetaMedia: process.env.MEDIA_DIR ?? "media",
  fotoMaxBytes: 2 * 1024 * 1024,
};
