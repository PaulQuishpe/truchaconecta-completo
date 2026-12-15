import { Stack } from "expo-router";

import { useAuth } from "@/modules/auth/presentation/AuthContext";
import { BloqueoBiometrico } from "@/modules/perifericos/presentation/components/BloqueoBiometrico";
import { colores } from "@/shared/theme/colores";

export default function AppLayout() {
  const { cerrarSesion } = useAuth();

  // Semana 7: con sesión iniciada, al abrir la app se pide huella o rostro (si el teléfono
  // los tiene registrados). Si la persona no se identifica, puede reintentar o cerrar sesión.
  return (
    <BloqueoBiometrico alSalir={() => void cerrarSesion()}>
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
        <Stack.Screen name="escaner" options={{ title: "Escanear QR / barras" }} />
      </Stack>
    </BloqueoBiometrico>
  );
}
