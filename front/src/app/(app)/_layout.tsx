import { Stack } from "expo-router";

import { useAuth } from "@/modules/auth/presentation/AuthContext";
import { VigilanteInactividad } from "@/modules/auth/presentation/components/VigilanteInactividad";
import { ProveedorBienvenida } from "@/modules/inicio/presentation/Bienvenida";
import { BloqueoBiometrico } from "@/modules/perifericos/presentation/components/BloqueoBiometrico";
import { conFondoAgua } from "@/shared/components/FondoAgua";
import { colores } from "@/shared/theme/colores";

export default function AppLayout() {
  const { cerrarSesion, sesionRestaurada } = useAuth();

  // Semana 7: si la sesión estaba guardada, al ABRIR la app se pide huella o rostro (si el
  // teléfono los tiene registrados). Justo después de escribir la contraseña no se pide.
  // Si la persona no se identifica, puede reintentar o cerrar sesión.
  return (
    // Guía final: tras unos minutos sin tocar la pantalla, la sesión se cierra y se borra el token.
    <VigilanteInactividad alExpirar={() => void cerrarSesion()}>
    <BloqueoBiometrico activo={sesionRestaurada} alSalir={() => void cerrarSesion()}>
    <ProveedorBienvenida>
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
        <Stack.Screen name="ventas/[id]" options={{ title: "Venta de alevines" }} />
        <Stack.Screen name="ventas/nueva" options={{ title: "Publicar venta" }} />
        <Stack.Screen name="ventas/editar/[id]" options={{ title: "Editar venta" }} />
        <Stack.Screen name="reservas/nueva" options={{ title: "Reservar alevines" }} />
        <Stack.Screen name="reservas/[id]" options={{ title: "Reserva" }} />
        <Stack.Screen name="reservas/confirmar/[id]" options={{ title: "Confirmar reserva" }} />
        <Stack.Screen name="historial-compras" options={{ title: "Historial de compras" }} />
        <Stack.Screen name="importaciones/nueva" options={{ title: "Nueva importación" }} />
        <Stack.Screen name="importaciones/[id]" options={{ title: "Importación" }} />
        <Stack.Screen name="importaciones/editar/[id]" options={{ title: "Editar importación" }} />
        <Stack.Screen name="administradores" options={{ title: "Administradores" }} />
        <Stack.Screen name="escaner" options={{ title: "Escanear QR / barras" }} />
      </Stack>
    </ProveedorBienvenida>
    </BloqueoBiometrico>
    </VigilanteInactividad>
  );
}
