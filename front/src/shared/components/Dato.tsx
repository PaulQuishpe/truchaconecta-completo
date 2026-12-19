import { StyleSheet, Text, View } from "react-native";

import { colores } from "../theme/colores";

/** Recuadro pequeño "Etiqueta / Valor" para mostrar cifras en cuadrícula. */
export function Dato({ etiqueta, valor, nota, color }: { etiqueta: string; valor: string; nota?: string; color?: string }) {
  return (
    <View style={styles.caja}>
      <Text style={styles.etiqueta}>{etiqueta}</Text>
      <Text style={[styles.valor, color ? { color } : null]}>{valor}</Text>
      {nota ? <Text style={styles.nota}>{nota}</Text> : null}
    </View>
  );
}

/** Fila de dos Dato del mismo ancho. */
export function FilaDatos({ children }: { children: React.ReactNode }) {
  return <View style={styles.fila}>{children}</View>;
}

const styles = StyleSheet.create({
  caja: { flex: 1, backgroundColor: colores.superficie, borderWidth: 1, borderColor: colores.borde, borderRadius: 14, padding: 10, gap: 1 },
  etiqueta: { fontSize: 12, fontWeight: "700", color: colores.textoSuave },
  valor: { fontSize: 17, fontWeight: "900", color: colores.texto },
  nota: { fontSize: 11, color: colores.textoSuave },
  fila: { flexDirection: "row", gap: 8 },
});
