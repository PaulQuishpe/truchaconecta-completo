/** ADAPTADOR: GPS con expo-location. Es la ÚNICA clase que conoce "expo-location" (patrón Adapter). */
import * as Location from "expo-location";

import type { EstadoPermiso, ProveedorUbicacion, PuntoGps } from "../../domain/ports";

export class UbicacionExpo implements ProveedorUbicacion {
  async pedirPermiso(): Promise<EstadoPermiso> {
    // "Foreground" = solo mientras la app está abierta (no se pide rastreo en segundo plano).
    const respuesta = await Location.requestForegroundPermissionsAsync();
    if (respuesta.granted) return "concedido";
    // canAskAgain = false: el usuario marcó "No volver a preguntar".
    return respuesta.canAskAgain ? "denegado" : "bloqueado";
  }

  async leerPosicion(): Promise<PuntoGps> {
    // Balanced: precisión de ~100 m con poco gasto de batería.
    const posicion = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
    return { latitud: posicion.coords.latitude, longitud: posicion.coords.longitude };
  }
}
