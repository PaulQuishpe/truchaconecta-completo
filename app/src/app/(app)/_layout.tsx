import { Stack } from "expo-router";

import { colores } from "@/shared/theme/colores";

export default function AppLayout() {
  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: colores.primario },
        headerTintColor: colores.sobrePrimario,
      }}
    >
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="lotes/nuevo" options={{ title: "Registrar lote" }} />
      <Stack.Screen name="lotes/[id]" options={{ title: "Editar lote" }} />
      <Stack.Screen name="reservas/nueva" options={{ title: "Nueva reserva" }} />
      <Stack.Screen name="reservas/[id]" options={{ title: "Reserva" }} />
    </Stack>
  );
}
