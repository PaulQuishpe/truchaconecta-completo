import { Pressable, StyleSheet, Text, View } from "react-native";

import { colores } from "@/shared/theme/colores";

import type { Lote } from "../../domain/entities/Lote";

const ETIQUETA = {
  planificado: "Planificado",
  en_transito: "En tránsito",
  recibido: "Recibido",
  distribuido: "Distribuido",
} as const;

type Props = { lote: Lote; onPress: () => void };

export function LoteCard({ lote, onPress }: Props) {
  const agotado = lote.disponible <= 0;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [styles.tarjeta, pressed && styles.presionado]}
    >
      <View style={styles.fila}>
        <Text style={styles.codigo}>{lote.codigo}</Text>
        <Text style={[styles.estado, agotado && styles.agotado]}>{agotado ? "Agotado" : ETIQUETA[lote.estado]}</Text>
      </View>
      <Text style={styles.producto}>{lote.producto}</Text>
      <Text style={styles.detalle}>Importación: {lote.fechaImportacion}</Text>
      <Text style={styles.detalle}>Llegada estimada: {lote.fechaLlegadaEstimada}</Text>
      <Text style={styles.disponible}>
        Disponible: {lote.disponible.toLocaleString("es")} de {lote.cantidadTotal.toLocaleString("es")} · $
        {lote.precioUnitario.toFixed(3)} c/u
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  tarjeta: {
    backgroundColor: colores.superficie,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colores.borde,
    padding: 16,
    gap: 3,
  },
  presionado: { opacity: 0.7 },
  fila: { flexDirection: "row", justifyContent: "space-between" },
  codigo: { fontSize: 18, fontWeight: "700", color: colores.texto },
  estado: { fontSize: 12, fontWeight: "700", color: colores.primario },
  agotado: { color: colores.error },
  producto: { fontSize: 15, color: colores.texto },
  detalle: { fontSize: 13, color: colores.textoSuave },
  disponible: { fontSize: 14, fontWeight: "600", color: colores.exito, marginTop: 4 },
});
