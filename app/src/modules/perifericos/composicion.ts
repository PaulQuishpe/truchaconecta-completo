/**
 * RAÍZ DE COMPOSICIÓN DE LOS PERIFÉRICOS
 * Único archivo que une cada servicio con su adaptador real de Expo.
 * Para cambiar expo-location por otra librería: nuevo adaptador + cambiar UNA línea aquí (O, D).
 */
import { ServicioBiometria } from "./application/servicios/ServicioBiometria";
import { ServicioCompartir } from "./application/servicios/ServicioCompartir";
import { ServicioFotos } from "./application/servicios/ServicioFotos";
import { ServicioMovimiento } from "./application/servicios/ServicioMovimiento";
import { ServicioNotificaciones } from "./application/servicios/ServicioNotificaciones";
import { ServicioUbicacion } from "./application/servicios/ServicioUbicacion";
import { BiometriaExpo } from "./infrastructure/adaptadores/BiometriaExpo";
import { CompartirNativo } from "./infrastructure/adaptadores/CompartirNativo";
import { FotosExpo } from "./infrastructure/adaptadores/FotosExpo";
import { HapticoExpo } from "./infrastructure/adaptadores/HapticoExpo";
import { MovimientoExpo } from "./infrastructure/adaptadores/MovimientoExpo";
import { NotificacionesExpo } from "./infrastructure/adaptadores/NotificacionesExpo";
import { UbicacionExpo } from "./infrastructure/adaptadores/UbicacionExpo";

export const servicioUbicacion = new ServicioUbicacion(new UbicacionExpo());
export const servicioFotos = new ServicioFotos(new FotosExpo());
export const servicioBiometria = new ServicioBiometria(new BiometriaExpo());
export const servicioNotificaciones = new ServicioNotificaciones(new NotificacionesExpo());
export const servicioCompartir = new ServicioCompartir(new CompartirNativo());
export const servicioMovimiento = new ServicioMovimiento(new MovimientoExpo());
/** Vibración: se usa directo porque solo tiene tres métodos sin reglas de negocio. */
export const haptico = new HapticoExpo();

// Tipos mínimos que usan los hooks (así las pruebas pueden pasar un servicio falso).
export type ServicioUbicacionContrato = Pick<ServicioUbicacion, "obtenerPosicionActual">;
export type ServicioFotosContrato = Pick<ServicioFotos, "elegir">;
export type ServicioMovimientoContrato = Pick<ServicioMovimiento, "alSacudir">;
