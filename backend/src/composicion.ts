import { transaccion } from "./config/db";
import { AuthController } from "./controllers/AuthController";
import { LoteController } from "./controllers/LoteController";
import { ReservaController } from "./controllers/ReservaController";
import { LoteRepository } from "./repositories/LoteRepository";
import { ReservaRepository } from "./repositories/ReservaRepository";
import { UsuarioRepository } from "./repositories/UsuarioRepository";
import { AuthService } from "./services/AuthService";
import { ComprobanteService } from "./services/ComprobanteService";
import { LoteService } from "./services/LoteService";
import { ReservaService } from "./services/ReservaService";

// Único lugar donde se arma el servidor: repositorios -> servicios -> controladores.
export const usuarios = new UsuarioRepository();
const lotes = new LoteRepository();
const reservas = new ReservaRepository();
const comprobantes = new ComprobanteService();

export const authController = new AuthController(new AuthService(usuarios));
export const loteController = new LoteController(new LoteService(lotes));
export const reservaController = new ReservaController(
  new ReservaService(reservas, lotes, comprobantes, transaccion),
  comprobantes,
);
