import "dotenv/config";

function requerida(nombre: string): string {
  const valor = process.env[nombre];
  if (!valor) throw new Error(`Falta la variable ${nombre} en el archivo .env`);
  return valor;
}

export const env = {
  puerto: Number(process.env.PORT) || 3000,
  databaseUrl: requerida("DATABASE_URL"),
  jwtSecret: requerida("JWT_SECRET"),
  dbSsl: (process.env.DB_SSL ?? "true") === "true",
  carpetaComprobantes: process.env.UPLOADS_DIR ?? "uploads",
};
