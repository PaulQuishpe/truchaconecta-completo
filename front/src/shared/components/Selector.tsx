/** Selector segmentado (dos o tres opciones grandes, una activa). Accesible como grupo de radios. */
import { Pressable, StyleSheet, Text, View } from "react-native";

import { colores } from "../theme/colores";

type Opcion<T extends string> = { valor: T; texto: string; detalle?: string };

type Props<T extends string> = {
  opciones: Opcion<T>[];
  valor: T | "";
  onChange: (valor: T) => void;
  columnas?: 1 | 2;
  error?: string;
};

export function Selector<T extends string>({ opciones, valor, onChange, columnas = 2, error }: Props<T>) {
  return (
    <View style={styles.bloque} accessibilityRole="radiogroup">
      <View style={styles.rejilla}>
        {opciones.map((o) => {
          const activo = o.valor === valor;
          return (
            <Pressable
              key={o.valor}
              onPress={() => onChange(o.valor)}
              accessibilityRole="radio"
              accessibilityState={{ checked: activo }}
              style={[styles.opcion, columnas === 2 ? styles.mitad : styles.completa, activo && styles.activa]}
            >
              <Text style={[styles.titulo, activo && styles.tituloActivo]}>{o.texto}</Text>
              {o.detalle ? <Text style={[styles.detalle, activo && styles.detalleActivo]}>{o.detalle}</Text> : null}
            </Pressable>
          );
        })}
      </View>
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  bloque: { gap: 4 },
  rejilla: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  opcion: { minHeight: 52, borderRadius: 14, borderWidth: 1.5, borderColor: colores.borde, backgroundColor: colores.superficie, paddingHorizontal: 12, paddingVertical: 10, justifyContent: "center" },
  mitad: { width: "48.5%" },
  completa: { width: "100%" },
  activa: { borderColor: colores.primario, borderWidth: 2, backgroundColor: colores.infoFondo },
  titulo: { fontSize: 15, fontWeight: "800", color: colores.texto },
  tituloActivo: { color: colores.infoTexto },
  detalle: { fontSize: 12, color: colores.textoSuave },
  detalleActivo: { color: colores.infoTexto },
  error: { color: colores.error, fontSize: 13 },
});
