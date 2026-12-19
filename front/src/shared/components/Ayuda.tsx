/** Pequeño «ⓘ» junto a una palabra que puede confundir: al tocarlo explica en una línea. */
import { Pressable, StyleSheet, Text } from "react-native";

import { avisar } from "../dialogo";
import { colores } from "../theme/colores";

export function Ayuda({ titulo, texto }: { titulo: string; texto: string }) {
  return (
    <Pressable onPress={() => avisar(titulo, texto)} hitSlop={10} accessibilityRole="button" accessibilityLabel={`¿Qué es ${titulo}?`} style={styles.boton}>
      <Text style={styles.texto}>i</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  boton: { width: 20, height: 20, borderRadius: 10, borderWidth: 1.5, borderColor: colores.primario, alignItems: "center", justifyContent: "center" },
  texto: { fontSize: 12, fontWeight: "900", color: colores.primario, fontStyle: "italic" },
});
