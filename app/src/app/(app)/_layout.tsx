import { Stack } from "expo-router";

import { useAuth } from "@/modules/auth/presentation/AuthContext";
import { BloqueoBiometrico } from "@/modules/perifericos/presentation/components/BloqueoBiometrico";
import { conFondoAgua } from "@/shared/components/FondoAgua";
import { colores } from "@/shared/theme/colores";

export default function AppLayout() {
  const { cerrarSesion, sesionRestaurada } = useAuth();

  // Semana 7: si la sesión estaba guardada, al ABRIR la app se pide huella o rostro (si el
  // teléfono los tiene registrados). Justo después de escribir la contraseña no se pide.
  // Si la persona no se identifica, puede reintentar o cerrar sesión.
  return (
    <BloqueoBiometrico activo={sesionRestaurada} alSalir={() => void cerrarSesion()}>
      <Stack
        // Cada pantalla con su propio fondo de agua (la de abajo no se transparenta).
        screenLayout={conFondoAgua}
        screenOptions={{
          headerStyle: { backgroundColor: colores.primario },
          headerTintColor: colores.sobrePrimario,
          contentStyle: { backgroundColor: "transparent" },
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="lotes/nuevo" options={{ title: "Registrar lote" }} />
        <Stack.Screen name="lotes/[id]" options={{ title: "Editar lote" }} />
        <Stack.Screen name="reservas/nueva" options={{ title: "Nueva reserva" }} />
        <Stack.Screen name="reservas/[id]" options={{ title: "Reserva" }} />
        <Stack.Screen name="escaner" options={{ title: "Escanear QR / barras" }} />
      </Stack>
    </BloqueoBiometrico>
  );
}
