/** Estados comunes de una pantalla: cargando, error con "Reintentar" y lista vacía. */
import { ActivityIndicator, Image, type ImageSourcePropType, StyleSheet, Text, View } from "react-native";

import { colores } from "../theme/colores";
import { Boton } from "./Boton";

export function Cargando() {
  return (
    <View style={styles.centro}>
      <ActivityIndicator size="large" color={colores.primario} />
    </View>
  );
}

export function ErrorConReintento({ mensaje, alReintentar }: { mensaje: string; alReintentar: () => void }) {
  return (
    <View style={styles.aviso} accessibilityRole="alert">
      <Text style={styles.textoError}>{mensaje}</Text>
      <Boton titulo="Reintentar" variante="borde" onPress={alReintentar} />
    </View>
  );
}

export function Vacio({ texto, imagen }: { texto: string; imagen?: ImageSourcePropType }) {
  return (
    <View style={styles.vacio}>
      {imagen ? <Image source={imagen} style={styles.imagen} resizeMode="contain" /> : null}
      <Text style={styles.textoVacio}>{texto}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  centro: { flex: 1, alignItems: "center", justifyContent: "center", padding: 24 },
  aviso: { gap: 10, padding: 14, borderRadius: 14, borderWidth: 1, borderColor: colores.error, backgroundColor: "#FDECEE" },
  textoError: { color: colores.error, fontSize: 15 },
  vacio: { alignItems: "center", gap: 8, paddingVertical: 24 },
  imagen: { width: 220, height: 150 },
  textoVacio: { textAlign: "center", color: colores.textoSuave, fontSize: 15 },
});
