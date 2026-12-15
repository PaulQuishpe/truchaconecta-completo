import { Tabs } from "expo-router";
import { Text } from "react-native";

import { colores } from "@/shared/theme/colores";

const icono = (emoji: string) => () => <Text style={{ fontSize: 20 }}>{emoji}</Text>;

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: colores.primario,
        headerStyle: { backgroundColor: colores.primario },
        headerTintColor: colores.sobrePrimario,
      }}
    >
      <Tabs.Screen name="index" options={{ title: "Lotes", tabBarIcon: icono("🐟") }} />
      <Tabs.Screen name="reservas" options={{ title: "Reservas", tabBarIcon: icono("📋") }} />
      <Tabs.Screen name="perfil" options={{ title: "Perfil", tabBarIcon: icono("👤") }} />
    </Tabs>
  );
}
