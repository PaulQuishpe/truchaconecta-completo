import { Stack } from "expo-router";

import { conFondoAgua } from "@/shared/components/FondoAgua";
import { colores } from "@/shared/theme/colores";

export default function AuthLayout() {
  return (
    <Stack
      screenLayout={conFondoAgua}
      screenOptions={{
        headerStyle: { backgroundColor: colores.primario },
        headerTintColor: colores.sobrePrimario,
        contentStyle: { backgroundColor: "transparent" },
      }}
    >
      <Stack.Screen name="login" options={{ headerShown: false }} />
      <Stack.Screen name="registro" options={{ title: "Crear cuenta" }} />
    </Stack>
  );
}
