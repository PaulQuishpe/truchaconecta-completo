/** ADAPTADOR: huella o rostro con expo-local-authentication. */
import * as LocalAuthentication from "expo-local-authentication";

import type { ProveedorBiometria } from "../../domain/ports";

export class BiometriaExpo implements ProveedorBiometria {
  async disponible(): Promise<boolean> {
    return (await LocalAuthentication.hasHardwareAsync()) && (await LocalAuthentication.isEnrolledAsync());
  }

  async autenticar(motivo: string): Promise<boolean> {
    const r = await LocalAuthentication.authenticateAsync({
      promptMessage: motivo,
      cancelLabel: "Cancelar",
      // Si la huella falla varias veces, Android ofrece usar el PIN del teléfono.
      disableDeviceFallback: false,
    });
    return r.success;
  }
}
