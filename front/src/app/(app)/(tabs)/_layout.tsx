/**
 * Pestañas según el ROL:
 *  - Criadero:       Alevines (para reservar) · Avisos · Reservas · Perfil
 *    ("Ventas" es palabra del ADMINISTRADOR: el criadero ve alevines disponibles para comprar.)
 *  - Administrador:  Inicio (pendientes) · Ventas · Importaciones · Historial · Perfil
 * Tabs.Protected QUITA del menú las pestañas del otro rol (y si alguien intenta abrirlas por
 * enlace, lo devuelve a «Ventas»). Igual el servidor responde 403 a un criadero que pida datos
 * de administrador: el menú es comodidad, la seguridad está en el back.
 */
import { Tabs } from "expo-router";
import { Text } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useAuth } from "@/modules/auth/presentation/AuthContext";
import { useNoLeidos } from "@/modules/avisos/presentation/hooks/useNoLeidos";
import { conFondoAgua } from "@/shared/components/FondoAgua";
import { colores } from "@/shared/theme/colores";

const icono = (emoji: string) => () => <Text style={{ fontSize: 20 }}>{emoji}</Text>;

export default function TabsLayout() {
  const { esAdmin } = useAuth();
  const noLeidos = useNoLeidos();
  // La barra crece con los botones del sistema de Android (◀ ● ■) para no quedar debajo de ellos.
  const insets = useSafeAreaInsets();

  return (
    <Tabs
      screenLayout={conFondoAgua}
      screenOptions={{
        tabBarActiveTintColor: colores.primario,
        tabBarInactiveTintColor: colores.textoSuave,
        tabBarStyle: { backgroundColor: "rgba(255, 255, 255, 0.98)", borderTopColor: colores.borde, height: 60 + insets.bottom, paddingBottom: 6 + insets.bottom, paddingTop: 4 },
        tabBarLabelStyle: { fontSize: 12, fontWeight: "700" },
        headerStyle: { backgroundColor: colores.primario },
        headerTintColor: colores.sobrePrimario,
        headerTitleStyle: { fontWeight: "800" },
        sceneStyle: { backgroundColor: "transparent" },
      }}
    >
      <Tabs.Screen name="index" options={{ title: esAdmin ? "Inicio" : "Alevines", headerShown: false, tabBarIcon: icono(esAdmin ? "🏠" : "🐟") }} />
      <Tabs.Protected guard={!esAdmin}>
        <Tabs.Screen name="avisos" options={{ title: "Avisos", tabBarIcon: icono("🔔"), tabBarBadge: noLeidos > 0 ? noLeidos : undefined }} />
        <Tabs.Screen name="reservas" options={{ title: "Mis reservas", tabBarLabel: "Reservas", tabBarIcon: icono("📋") }} />
      </Tabs.Protected>
      <Tabs.Protected guard={esAdmin}>
        <Tabs.Screen name="ventas" options={{ title: "Ventas", headerShown: false, tabBarIcon: icono("🐟") }} />
        <Tabs.Screen name="importaciones" options={{ title: "Importaciones", tabBarIcon: icono("🚚") }} />
        <Tabs.Screen name="historial" options={{ title: "Historial de ventas", tabBarLabel: "Historial", tabBarIcon: icono("📊") }} />
      </Tabs.Protected>
      <Tabs.Screen name="perfil" options={{ title: "Perfil", tabBarIcon: icono("👤") }} />
    </Tabs>
  );
}
