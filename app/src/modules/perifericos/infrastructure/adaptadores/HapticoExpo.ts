/** ADAPTADOR: vibración con expo-haptics. Si el dispositivo no vibra (web), se ignora sin romper la app. */
import * as Haptics from "expo-haptics";

import type { ProveedorHaptico } from "../../domain/ports";

const seguro = (accion: () => Promise<void>) => accion().catch(() => undefined);

export class HapticoExpo implements ProveedorHaptico {
  toque() {
    return seguro(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light));
  }
  exito() {
    return seguro(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success));
  }
  error() {
    return seguro(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error));
  }
}
