/**
 * ADAPTADOR: notificaciones locales con expo-notifications.
 *
 * La librería se carga RECIÉN cuando se usa (y no al abrir la app). Si su parte nativa no
 * está disponible (por ejemplo, una versión de Expo Go que no coincide con la del proyecto),
 * las notificaciones simplemente no se muestran, pero la app NO se cae.
 */
import { Platform } from "react-native";

import { notificacionesDisponibles } from "@/shared/entorno";

import type { AvisoLocal, ProveedorNotificaciones } from "../../domain/ports";

type ModuloNotificaciones = typeof import("expo-notifications");

let modulo: ModuloNotificaciones | null | undefined;

/** Devuelve expo-notifications ya configurado, o null si no se puede usar en este teléfono. */
function cargar(): ModuloNotificaciones | null {
  if (modulo !== undefined) return modulo;
  // Expo Go en Android ya no trae expo-notifications: ni se intenta cargar (en el APK sí funciona).
  if (!notificacionesDisponibles()) {
    modulo = null;
    return modulo;
  }
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const Notifications = require("expo-notifications") as ModuloNotificaciones;
    // Cómo se muestra una notificación con la app ABIERTA: sin esto el sistema no la dibujaría.
    Notifications.setNotificationHandler({
      handleNotification: async () => ({
        shouldShowBanner: true,
        shouldShowList: true,
        shouldPlaySound: false,
        shouldSetBadge: false,
      }),
    });
    modulo = Notifications;
  } catch (error) {
    console.warn("Notificaciones no disponibles en este teléfono:", (error as Error).message);
    modulo = null;
  }
  return modulo;
}

export class NotificacionesExpo implements ProveedorNotificaciones {
  async pedirPermiso(): Promise<boolean> {
    const Notifications = cargar();
    if (!Notifications) return false;
    // Android 8+ exige un "canal": agrupa las notificaciones y el usuario puede configurarlo.
    if (Platform.OS === "android") {
      await Notifications.setNotificationChannelAsync("general", {
        name: "Avisos de TruchaConecta",
        importance: Notifications.AndroidImportance.DEFAULT,
      });
    }
    const actual = await Notifications.getPermissionsAsync();
    if (actual.granted) return true;
    return (await Notifications.requestPermissionsAsync()).granted;
  }

  async programar({ titulo, cuerpo, segundos }: AvisoLocal): Promise<void> {
    const Notifications = cargar();
    if (!Notifications) return;
    await Notifications.scheduleNotificationAsync({
      content: { title: titulo, body: cuerpo },
      // Con 0 segundos aparece de inmediato (trigger null).
      trigger:
        segundos > 0
          ? { type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds: segundos, channelId: "general" }
          : null,
    });
  }
}
