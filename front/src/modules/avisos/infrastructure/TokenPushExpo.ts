/**
 * ADAPTADOR: token de notificaciones push de Expo (ExponentPushToken[...]).
 *
 * TEORÍA — El servidor no puede escribirle al celular directamente. El celular pide a Expo un
 * TOKEN (su "dirección"), la app lo envía a Django y Django lo usa para mandar la notificación
 * por el servicio gratuito de Expo. Necesita el projectId de EAS (se crea con "eas init").
 */
import Constants from "expo-constants";
import { Platform } from "react-native";

import { notificacionesDisponibles } from "@/shared/entorno";

import type { ProveedorTokenPush } from "../domain/Aviso";

type ModuloNotificaciones = typeof import("expo-notifications");

export class TokenPushExpo implements ProveedorTokenPush {
  async obtenerToken(): Promise<string | null> {
    // En la web y en Expo Go (Android) no hay notificaciones push: queda la bandeja de avisos.
    if (!notificacionesDisponibles()) return null;
    let Notifications: ModuloNotificaciones;
    try {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      Notifications = require("expo-notifications") as ModuloNotificaciones;
    } catch {
      return null;
    }
    if (Platform.OS === "android") {
      await Notifications.setNotificationChannelAsync("general", {
        name: "Avisos de TruchaConecta",
        importance: Notifications.AndroidImportance.HIGH,
      });
    }
    const permiso = await Notifications.getPermissionsAsync();
    const concedido = permiso.granted || (await Notifications.requestPermissionsAsync()).granted;
    if (!concedido) return null;
    const projectId = Constants.expoConfig?.extra?.eas?.projectId ?? Constants.easConfig?.projectId;
    if (!projectId) return null; // falta "eas init": se usa solo la bandeja de avisos
    try {
      return (await Notifications.getExpoPushTokenAsync({ projectId })).data;
    } catch {
      // En el APK, Android necesita Firebase (google-services.json) para las push. Sin eso la app
      // sigue funcionando: los avisos llegan a la pestaña «Avisos».
      return null;
    }
  }
}
