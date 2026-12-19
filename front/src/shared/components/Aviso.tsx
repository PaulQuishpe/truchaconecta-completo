/** Recuadro de información (azul) o de atención (naranja) con un ícono y texto. */
import type { ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";

import { colores } from "../theme/colores";

export function Recuadro({ icono, children, tono = "info" }: { icono: string; children: ReactNode; tono?: "info" | "atencion" }) {
  const atencion = tono === "atencion";
  return (
    <View style={[styles.caja, atencion ? styles.atencion : styles.info]}>
      <Text style={styles.icono} accessibilityElementsHidden importantForAccessibility="no">{icono}</Text>
      <Text style={[styles.texto, { color: atencion ? colores.avisoTexto : colores.infoTexto }]}>{children}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  caja: { flexDirection: "row", gap: 10, alignItems: "flex-start", borderRadius: 14, padding: 12 },
  info: { backgroundColor: colores.infoFondo },
  atencion: { backgroundColor: colores.avisoFondo, borderWidth: 1, borderColor: colores.avisoBorde },
  icono: { fontSize: 18 },
  texto: { flex: 1, fontSize: 14, lineHeight: 20 },
});
