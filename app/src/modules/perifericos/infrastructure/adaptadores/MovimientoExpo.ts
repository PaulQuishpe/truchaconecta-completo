/** ADAPTADOR: acelerómetro con expo-sensors. */
import { Accelerometer } from "expo-sensors";
import { Platform } from "react-native";

import type { MuestraMovimiento, ProveedorMovimiento } from "../../domain/ports";

const sinEfecto = () => undefined;

export class MovimientoExpo implements ProveedorMovimiento {
  escuchar(alMedir: (muestra: MuestraMovimiento) => void): () => void {
    // En el navegador (web) no hay acelerómetro: "sacudir" simplemente no se activa.
    if (Platform.OS === "web") return sinEfecto;
    try {
      Accelerometer.setUpdateInterval(100); // 10 lecturas por segundo: suficiente para una sacudida
      const suscripcion = Accelerometer.addListener(alMedir);
      // La función devuelta APAGA el sensor; si nadie la llama, sigue gastando batería.
      return () => suscripcion.remove();
    } catch {
      // Teléfono sin acelerómetro: la pantalla sigue funcionando sin esta función.
      return sinEfecto;
    }
  }
}
