import { StyleSheet, Text, View } from "react-native";

export type TonoEtiqueta = "verde" | "naranja" | "azul" | "gris" | "rojo" | "primario";

const TONOS: Record<TonoEtiqueta, { fondo: string; texto: string }> = {
  verde: { fondo: "#E3F1E4", texto: "#1B5E20" },
  naranja: { fondo: "#FFF1DC", texto: "#8A4A12" },
  azul: { fondo: "#E2F1F4", texto: "#0B4F63" },
  gris: { fondo: "#E8EEF0", texto: "#2C434B" },
  rojo: { fondo: "#FCE8EA", texto: "#9F1239" },
  primario: { fondo: "#0B6E8A", texto: "#FFFFFF" },
};

/** Pastilla de color para estados (Abierta, Confirmada, Pendiente...). */
export function Etiqueta({ texto, tono = "gris" }: { texto: string; tono?: TonoEtiqueta }) {
  const t = TONOS[tono];
  return (
    <View style={[styles.pastilla, { backgroundColor: t.fondo }]}>
      <Text style={[styles.texto, { color: t.texto }]}>{texto}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pastilla: { borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4, alignSelf: "flex-start" },
  texto: { fontSize: 12, fontWeight: "800" },
});
