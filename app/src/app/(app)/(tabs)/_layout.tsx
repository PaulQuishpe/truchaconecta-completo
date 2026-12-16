import { Tabs } from "expo-router";
import { Text } from "react-native";

import { conFondoAgua } from "@/shared/components/FondoAgua";
import { colores } from "@/shared/theme/colores";

const icono = (emoji: string) => () => <Text style={{ fontSize: 20 }}>{emoji}</Text>;

export default function TabsLayout() {
  return (
    <Tabs
      screenLayout={conFondoAgua}
      screenOptions={{
        tabBarActiveTintColor: colores.primario,
        tabBarInactiveTintColor: colores.textoSuave,
        tabBarStyle: { backgroundColor: "rgba(255, 255, 255, 0.96)", borderTopColor: colores.borde },
        headerStyle: { backgroundColor: colores.primario },
        headerTintColor: colores.sobrePrimario,
        headerTitleStyle: { fontWeight: "800" },
        sceneStyle: { backgroundColor: "transparent" },
      }}
    >
      <Tabs.Screen name="index" options={{ title: "Lotes", tabBarIcon: icono("🐟") }} />
      <Tabs.Screen name="reservas" options={{ title: "Reservas", tabBarIcon: icono("📋") }} />
      <Tabs.Screen name="perfil" options={{ title: "Perfil", tabBarIcon: icono("👤") }} />
    </Tabs>
  );
}
