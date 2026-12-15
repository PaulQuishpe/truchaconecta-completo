/** ADAPTADOR: acelerómetro con expo-sensors. */
import { Accelerometer } from "expo-sensors";

import type { MuestraMovimiento, ProveedorMovimiento } from "../../domain/ports";

export class MovimientoExpo implements ProveedorMovimiento {
  escuchar(alMedir: (muestra: MuestraMovimiento) => void): () => void {
    Accelerometer.setUpdateInterval(100); // 10 lecturas por segundo: suficiente para una sacudida
    const suscripcion = Accelerometer.addListener(alMedir);
    // La función devuelta APAGA el sensor; si nadie la llama, sigue gastando batería.
    return () => suscripcion.remove();
  }
}
