/** Línea de avance de una reserva: Reservada → Confirmada → En camino → Entregada. */
import { StyleSheet, Text, View } from "react-native";

import { colores } from "@/shared/theme/colores";

import type { EstadoReserva } from "../../domain/entities/Reserva";
import { PASOS, TEXTO_ESTADO } from "../../domain/rules/reglasReserva";

export function LineaAvance({ estado }: { estado: EstadoReserva }) {
  if (estado === "cancelada") return <Text style={styles.cancelada}>Reserva cancelada</Text>;
  const actual = PASOS.indexOf(estado);
  return (
    <View style={styles.fila} accessibilityLabel={`Estado: ${TEXTO_ESTADO[estado]}`}>
      {PASOS.map((paso, i) => (
        <View key={paso} style={styles.paso}>
          <View style={[styles.barra, i <= actual && styles.barraActiva]} />
          <Text style={[styles.texto, i <= actual && styles.textoActivo, i === actual && styles.textoActual]}>{TEXTO_ESTADO[paso]}</Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  fila: { flexDirection: "row", gap: 4 },
  paso: { flex: 1, gap: 4 },
  barra: { height: 6, borderRadius: 3, backgroundColor: colores.fondoBarra },
  barraActiva: { backgroundColor: colores.primario },
  texto: { fontSize: 11, color: colores.textoSuave },
  textoActivo: { color: colores.infoTexto },
  textoActual: { fontWeight: "800" },
  cancelada: { fontSize: 13, fontWeight: "800", color: colores.error },
});
