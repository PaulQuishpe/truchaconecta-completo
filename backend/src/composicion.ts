import { transaccion } from "./config/db";
import { env } from "./config/env";
import { AuthController } from "./controllers/AuthController";
import { LoteController } from "./controllers/LoteController";
import { ReservaController } from "./controllers/ReservaController";
import type {
  AlmacenArchivos,
  RepositorioLotes,
  RepositorioReservas,
  RepositorioSesiones,
  RepositorioUsuarios,
} from "./interfaces/repositorios";
import type { Transaccion } from "./repositories/consulta";
import { AlmacenArchivosDisco } from "./repositories/AlmacenArchivosDisco";
import { LoteRepository } from "./repositories/LoteRepository";
import { ReservaRepository } from "./repositories/ReservaRepository";
import { SesionRepository } from "./repositories/SesionRepository";
import { UsuarioRepository } from "./repositories/UsuarioRepository";
import { AuthService } from "./services/AuthService";
import { ComprobanteService } from "./services/ComprobanteService";
import { LoteService } from "./services/LoteService";
import { ReservaService } from "./services/ReservaService";

/**
 * RAÍZ DE COMPOSICIÓN: único lugar donde se arma el servidor
 * repositorios -> servicios -> controladores.
 *
 * Semana 6: se separó en una FÁBRICA (construirControladores) que recibe las dependencias.
 * El servidor real le pasa los repositorios de PostgreSQL; las pruebas le pasan repositorios
 * en memoria (principios D y L de SOLID). Para cambiar de base solo se modifica este archivo (O).
 */
export interface Dependencias {
  usuarios: RepositorioUsuarios;
  sesiones: RepositorioSesiones;
  lotes: RepositorioLotes;
  reservas: RepositorioReservas;
  comprobantes: ComprobanteService;
  archivos: AlmacenArchivos;
  transaccion: Transaccion;
}

export interface Controladores {
  authController: AuthController;
  loteController: LoteController;
  reservaController: ReservaController;
}

export function construirControladores(d: Dependencias): Controladores {
  return {
    authController: new AuthController(new AuthService(d.usuarios, d.sesiones)),
    loteController: new LoteController(new LoteService(d.lotes, d.archivos, env.fotoMaxBytes)),
    reservaController: new ReservaController(
      new ReservaService(d.reservas, d.lotes, d.comprobantes, d.transaccion),
      d.comprobantes,
    ),
  };
}

// --- Piezas reales (PostgreSQL / Supabase) ---
export const usuarios = new UsuarioRepository();

export const dependenciasReales: Dependencias = {
  usuarios,
  sesiones: new SesionRepository(),
  lotes: new LoteRepository(),
  reservas: new ReservaRepository(),
  comprobantes: new ComprobanteService(),
  archivos: new AlmacenArchivosDisco(env.carpetaMedia),
  transaccion,
};
