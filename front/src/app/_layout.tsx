import { DefaultTheme, Stack, ThemeProvider } from "expo-router";
import { ActivityIndicator, ImageBackground, Platform, StyleSheet, View } from "react-native";

import { AuthProvider, useAuth } from "@/modules/auth/presentation/AuthContext";
import { ProveedorAvisos } from "@/shared/components/Avisador";
import { AvisoServidor } from "@/shared/components/AvisoServidor";
import { colores } from "@/shared/theme/colores";
import { imagenes } from "@/shared/theme/imagenes";

// Tema de navegación con fondo TRANSPARENTE: así todas las pantallas dejan ver la imagen de agua.
const tema = {
  ...DefaultTheme,
  colors: { ...DefaultTheme.colors, background: "transparent", primary: colores.primario, card: colores.primario },
};

function Navegacion() {
  const { perfil, cargando } = useAuth();

  if (cargando) {
    return (
      <View style={styles.centro}>
        <ActivityIndicator size="large" color={colores.primario} />
      </View>
    );
  }

  // Sin sesión solo se ve el grupo (auth); con sesión, el grupo (app).
  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: "transparent" } }}>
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
    // La imagen de fondo de agua queda detrás de TODA la app.
    <ImageBackground source={imagenes.fondo} style={styles.fondo} resizeMode="cover">
      {/* En el computador la app se ve como una columna centrada (no estirada a todo el ancho). */}
      <View style={Platform.OS === "web" ? styles.marcoWeb : styles.fondo}>
        <ThemeProvider value={tema}>
          <ProveedorAvisos>
            <AuthProvider>
              <Navegacion />
            </AuthProvider>
            <AvisoServidor />
          </ProveedorAvisos>
        </ThemeProvider>
      </View>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  fondo: { flex: 1, backgroundColor: colores.fondoSolido },
  centro: { flex: 1, alignItems: "center", justifyContent: "center" },
  marcoWeb: {
    flex: 1,
    width: "100%",
    maxWidth: 560,
    alignSelf: "center",
    overflow: "hidden",
    backgroundColor: colores.fondoSolido,
    shadowColor: "#0B3B47",
    shadowOpacity: 0.25,
    shadowRadius: 24,
  },
});
