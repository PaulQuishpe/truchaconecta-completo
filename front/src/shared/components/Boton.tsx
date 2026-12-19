import { ActivityIndicator, Pressable, StyleSheet, Text } from "react-native";

import { colores } from "../theme/colores";

type Props = {
  titulo: string;
  onPress: () => void;
  variante?: "primario" | "borde" | "peligro";
  cargando?: boolean;
};

export function Boton({ titulo, onPress, variante = "primario", cargando = false }: Props) {
  return (
    <Pressable
      onPress={onPress}
      disabled={cargando}
      accessibilityRole="button"
      style={({ pressed }) => [
        styles.boton,
        variante === "borde" && styles.borde,
        variante === "peligro" && styles.peligro,
        (pressed || cargando) && styles.presionado,
      ]}
    >
      {cargando ? (
        <ActivityIndicator color={variante === "borde" ? colores.primario : colores.sobrePrimario} />
      ) : (
        <Text style={[styles.texto, variante === "borde" && styles.textoBorde]}>{titulo}</Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  boton: {
    backgroundColor: colores.primario,
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: "center",
    // Sombra suave: el botón "flota" sobre el fondo de agua.
    shadowColor: "#0B3B47",
    shadowOpacity: 0.18,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
    elevation: 2,
  },
  borde: { backgroundColor: "rgba(255, 255, 255, 0.88)", borderWidth: 1.5, borderColor: colores.primario, elevation: 0, shadowOpacity: 0 },
  peligro: { backgroundColor: colores.error },
  presionado: { opacity: 0.7 },
  texto: { color: colores.sobrePrimario, fontSize: 16, fontWeight: "600" },
  textoBorde: { color: colores.primario },
});
