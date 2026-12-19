import { useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View, type TextInputProps } from "react-native";

import { colores } from "../theme/colores";

type Props = TextInputProps & {
  etiqueta: string;
  error?: string;
  /** true = campo de contraseña con botón para MOSTRAR u OCULTAR lo que se escribe. */
  contrasena?: boolean;
};

export function CampoTexto({ etiqueta, error, style, contrasena = false, ...resto }: Props) {
  const [visible, setVisible] = useState(false);
  return (
    <View style={styles.contenedor}>
      <Text style={styles.etiqueta}>{etiqueta}</Text>
      <View style={styles.fila}>
        <TextInput
          accessibilityLabel={etiqueta}
          placeholderTextColor={colores.textoSuave}
          autoCapitalize="none"
          style={[styles.input, contrasena && styles.conBoton, error ? styles.inputError : null, resto.editable === false && styles.deshabilitado, style]}
          {...resto}
          secureTextEntry={contrasena ? !visible : resto.secureTextEntry}
          autoCorrect={contrasena ? false : resto.autoCorrect}
        />
        {contrasena ? (
          <Pressable
            onPress={() => setVisible((v) => !v)}
            style={styles.ojo}
            accessibilityRole="button"
            accessibilityLabel={visible ? "Ocultar contraseña" : "Mostrar contraseña"}
            hitSlop={8}
          >
            <Text style={styles.ojoTexto}>{visible ? "🙈 Ocultar" : "👁 Mostrar"}</Text>
          </Pressable>
        ) : null}
      </View>
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  contenedor: { gap: 4 },
  etiqueta: { fontSize: 14, fontWeight: "600", color: colores.texto },
  fila: { justifyContent: "center" },
  input: {
    backgroundColor: colores.superficie,
    borderWidth: 1,
    borderColor: colores.borde,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 16,
    color: colores.texto,
  },
  conBoton: { paddingRight: 104 },
  inputError: { borderColor: colores.error },
  deshabilitado: { backgroundColor: "#EEF2F4", color: colores.textoSuave },
  ojo: { position: "absolute", right: 6, minHeight: 40, paddingHorizontal: 10, justifyContent: "center", borderRadius: 8 },
  ojoTexto: { fontSize: 14, fontWeight: "700", color: colores.primario },
  error: { fontSize: 13, color: colores.error },
});
