import type { ReactNode } from "react";
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";

import { colores } from "../theme/colores";

type Props = { children: ReactNode; onPress?: () => void; estilo?: StyleProp<ViewStyle>; etiqueta?: string };

/** Tarjeta blanca de bordes redondeados. Si recibe onPress se puede tocar. */
export function Tarjeta({ children, onPress, estilo, etiqueta }: Props) {
  if (!onPress) return <View style={[styles.tarjeta, estilo]}>{children}</View>;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={etiqueta}
      style={({ pressed }) => [styles.tarjeta, estilo, pressed && styles.presionada]}
    >
      {children}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  tarjeta: {
    backgroundColor: colores.superficie,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colores.borde,
    padding: 14,
    gap: 6,
  },
  presionada: { opacity: 0.8 },
});
