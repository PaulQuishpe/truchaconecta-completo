import { Stack } from "expo-router";
import { ActivityIndicator, View } from "react-native";

import { AuthProvider, useAuth } from "@/modules/auth/presentation/AuthContext";
import { colores } from "@/shared/theme/colores";

function Navegacion() {
  const { perfil, cargando } = useAuth();

  if (cargando) {
    return (
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: colores.fondo }}>
        <ActivityIndicator size="large" color={colores.primario} />
      </View>
    );
  }

  // Sin sesión solo se ve el grupo (auth); con sesión, el grupo (app).
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Protected guard={!perfil}>
        <Stack.Screen name="(auth)" />
      </Stack.Protected>
      <Stack.Protected guard={!!perfil}>
        <Stack.Screen name="(app)" />
      </Stack.Protected>
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <AuthProvider>
      <Navegacion />
    </AuthProvider>
  );
}
