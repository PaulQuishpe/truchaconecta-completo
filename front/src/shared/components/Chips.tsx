import { Pressable, StyleSheet, Text, View } from "react-native";

import { colores } from "../theme/colores";

type Opcion<T extends string> = { valor: T; texto: string };

type Props<T extends string> = {
  etiqueta?: string;
  opciones: Opcion<T>[];
  valor: T;
  onChange: (valor: T) => void;
  deshabilitado?: boolean;
  error?: string;
};

export function Chips<T extends string>({
  etiqueta,
  opciones,
  valor,
  onChange,
  deshabilitado = false,
  error,
}: Props<T>) {
  return (
    <View style={styles.contenedor}>
      {etiqueta ? <Text style={styles.etiqueta}>{etiqueta}</Text> : null}
      <View style={styles.fila}>
        {opciones.map((o) => {
          const activo = o.valor === valor;
          return (
            <Pressable
              key={o.valor}
              disabled={deshabilitado}
              onPress={() => onChange(o.valor)}
              accessibilityRole="button"
              style={[styles.chip, activo && styles.activo, deshabilitado && styles.apagado]}
            >
              <Text style={[styles.texto, activo && styles.textoActivo]}>{o.texto}</Text>
            </Pressable>
          );
        })}
      </View>
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  contenedor: { gap: 6 },
  etiqueta: { fontSize: 14, fontWeight: "600", color: colores.texto },
  fila: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: "#E4EDF1",
  },
  activo: { backgroundColor: colores.primario },
  apagado: { opacity: 0.6 },
  texto: { fontSize: 14, color: colores.texto },
  textoActivo: { color: colores.sobrePrimario, fontWeight: "600" },
  error: { fontSize: 13, color: colores.error },
});
