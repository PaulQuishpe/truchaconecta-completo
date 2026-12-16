/**
 * Fondo de agua de TruchaConecta.
 *
 * Cada pantalla pinta SU PROPIO fondo (no uno transparente compartido): así, cuando una pantalla
 * se abre encima de otra, la de abajo no se ve a través. Se aplica a todas las pantallas con la
 * opción "screenLayout" de los navegadores (Stack y Tabs).
 */
import type { ReactNode } from "react";
import { ImageBackground, StyleSheet } from "react-native";

import { colores } from "../theme/colores";
import { imagenes } from "../theme/imagenes";

export function FondoAgua({ children }: { children: ReactNode }) {
  return (
    <ImageBackground source={imagenes.fondo} style={styles.fondo} resizeMode="cover">
      {children}
    </ImageBackground>
  );
}

/** Para usar en screenLayout: envuelve cada pantalla con el fondo. */
export const conFondoAgua = ({ children }: { children: ReactNode }) => <FondoAgua>{children}</FondoAgua>;

const styles = StyleSheet.create({
  fondo: { flex: 1, backgroundColor: colores.fondoSolido },
});
