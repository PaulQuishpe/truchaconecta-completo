/** Indicador de un formulario por PASOS: «Paso 2 de 4 · Precio» con puntos. */
import { StyleSheet, Text, View } from "react-native";

import { colores } from "../theme/colores";

export function Pasos({ actual, titulos }: { actual: number; titulos: string[] }) {
  return (
    <View style={styles.bloque} accessibilityRole="progressbar" accessibilityLabel={`Paso ${actual + 1} de ${titulos.length}: ${titulos[actual]}`}>
      <View style={styles.fila}>
        {titulos.map((t, i) => (
          <View key={t} style={styles.paso}>
            <View style={[styles.punto, i < actual && styles.hecho, i === actual && styles.actual]}>
              <Text style={[styles.numero, i <= actual && styles.numeroActivo]}>{i < actual ? "✓" : i + 1}</Text>
            </View>
            <Text style={[styles.titulo, i === actual && styles.tituloActual]} numberOfLines={1}>{t}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bloque: { backgroundColor: colores.superficie, borderRadius: 14, paddingVertical: 10, paddingHorizontal: 6 },
  fila: { flexDirection: "row" },
  paso: { flex: 1, alignItems: "center", gap: 4 },
  punto: { width: 30, height: 30, borderRadius: 15, backgroundColor: colores.botonApagadoFondo, alignItems: "center", justifyContent: "center" },
  hecho: { backgroundColor: colores.botonVerde },
  actual: { backgroundColor: colores.botonAzul },
  numero: { fontWeight: "900", color: colores.botonApagadoTexto },
  numeroActivo: { color: "#FFFFFF" },
  titulo: { fontSize: 11, color: colores.textoSuave, fontWeight: "700" },
  tituloActual: { color: colores.texto, fontWeight: "900" },
});
