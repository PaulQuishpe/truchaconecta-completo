/**
 * ¿Se puede usar expo-notifications en este teléfono?
 * Desde Expo SDK 53, Expo Go para Android ya NO incluye la parte nativa de expo-notifications:
 * con solo cargar la librería la app muestra un error. En el APK (EAS Build) sí funciona.
 *
 * En vez de adivinar "¿estoy en Expo Go?" (cambia entre versiones), se le pregunta al teléfono
 * si los módulos nativos existen. requireOptionalNativeModule devuelve null sin lanzar error.
 */
import Constants, { ExecutionEnvironment } from "expo-constants";
import { requireOptionalNativeModule } from "expo";
import { Platform } from "react-native";

export function esExpoGoAndroid(): boolean {
  return Platform.OS === "android" && Constants.executionEnvironment === ExecutionEnvironment.StoreClient;
}

export function notificacionesDisponibles(): boolean {
  if (Platform.OS === "web" || esExpoGoAndroid()) return false;
  try {
    const nativos = ["ExpoPushTokenManager", "ExpoNotificationPermissionsModule"];
    if (Platform.OS === "android") nativos.push("ExpoTopicSubscriptionModule");
    return nativos.every((nombre) => requireOptionalNativeModule(nombre) != null);
  } catch {
    return false;
  }
}
