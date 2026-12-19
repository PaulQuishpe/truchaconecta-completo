/**
 * Barra «Conectando con el servidor…» mientras el servidor en la nube despierta (hasta 1 minuto
 * la primera vez del día). Si no hay internet, lo dice y ofrece reintentar.
 */
import { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { obtenerUrlApi } from "@/core/api/clienteApi";
import { alCambiarServidor, despertar, estadoServidor } from "@/core/api/servidor";

import { colores } from "../theme/colores";

export function AvisoServidor() {
  const [estado, setEstado] = useState(estadoServidor());
  const insets = useSafeAreaInsets();

  useEffect(() => {
    const quitar = alCambiarServidor(setEstado);
    try {
      void despertar(obtenerUrlApi());
    } catch {
      // Falta la URL en .env: la pantalla de inicio de sesión ya lo explica.
    }
    return () => {
      quitar();
    };
  }, []);

  if (estado !== "despertando" && estado !== "sin_conexion") return null;
  const sinConexion = estado === "sin_conexion";
  return (
    <View style={[styles.barra, { paddingTop: insets.top + 6 }, sinConexion && styles.error]} accessibilityRole="alert" accessibilityLiveRegion="polite">
      {sinConexion ? <Text style={styles.icono}>📡</Text> : <ActivityIndicator color="#FFFFFF" />}
      <Text style={styles.texto}>
        {sinConexion ? "No hay conexión con el servidor. Revisa tu internet." : "Conectando con el servidor… la primera vez del día puede tardar hasta 1 minuto."}
      </Text>
      {sinConexion ? (
        <Pressable onPress={() => void despertar(obtenerUrlApi())} style={styles.boton} accessibilityRole="button">
          <Text style={styles.botonTexto}>Reintentar</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  barra: { position: "absolute", top: 0, left: 0, right: 0, zIndex: 900, elevation: 15, flexDirection: "row", alignItems: "center", gap: 10, backgroundColor: colores.botonAzul, paddingHorizontal: 14, paddingBottom: 10 },
  error: { backgroundColor: colores.botonRojo },
  icono: { fontSize: 18 },
  texto: { flex: 1, color: "#FFFFFF", fontSize: 13, fontWeight: "700" },
  boton: { backgroundColor: "#FFFFFF", borderRadius: 8, paddingHorizontal: 10, paddingVertical: 6 },
  botonTexto: { color: colores.botonRojo, fontWeight: "900", fontSize: 13 },
});
