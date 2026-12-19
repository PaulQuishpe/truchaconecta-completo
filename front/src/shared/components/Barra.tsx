import { StyleSheet, View } from "react-native";

import { colores } from "../theme/colores";

type Tramo = { valor: number; color: string };

/** Barra horizontal con uno o varios tramos de color (por ejemplo confirmados / pendientes / libres). */
export function Barra({ tramos, total, alto = 10 }: { tramos: Tramo[]; total: number; alto?: number }) {
  return (
    <View style={[styles.fondo, { height: alto, borderRadius: alto / 2 }]} accessibilityRole="progressbar">
      {tramos.map((t, i) => (
        <View key={i} style={{ width: `${total > 0 ? Math.min(100, (t.valor * 100) / total) : 0}%`, backgroundColor: t.color }} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  fondo: { flexDirection: "row", overflow: "hidden", backgroundColor: colores.fondoBarra },
});
