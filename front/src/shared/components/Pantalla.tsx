/**
 * Contenedor de pantalla: desplazable, con "jalar para recargar" y una zona fija abajo (pie)
 * para el botón principal. Se adapta al teclado para que no tape los campos.
 */
import { BottomTabBarHeightContext } from "expo-router/tabs";
import { useContext, type ReactNode } from "react";
import { KeyboardAvoidingView, Platform, RefreshControl, ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { colores } from "../theme/colores";

type Props = {
  children: ReactNode;
  pie?: ReactNode;
  refrescando?: boolean;
  alRefrescar?: () => void;
};

export function Pantalla({ children, pie, refrescando = false, alRefrescar }: Props) {
  // Android dibuja la app hasta el borde: sin este margen, el botón del pie quedaba DEBAJO de
  // los botones del sistema (◀ ● ■) y no se podía tocar. Dentro de las pestañas no hace falta:
  // la barra de pestañas ya ocupa ese espacio.
  const insets = useSafeAreaInsets();
  const enPestanas = useContext(BottomTabBarHeightContext) !== undefined;
  const margenInferior = enPestanas ? 0 : insets.bottom;
  return (
    <KeyboardAvoidingView style={styles.pantalla} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <ScrollView
        contentContainerStyle={styles.contenido}
        keyboardShouldPersistTaps="handled"
        refreshControl={alRefrescar ? <RefreshControl refreshing={refrescando} onRefresh={alRefrescar} tintColor={colores.primario} /> : undefined}
      >
        {children}
      </ScrollView>
      {pie ? <View style={[styles.pie, { paddingBottom: 16 + margenInferior }]}>{pie}</View> : null}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  pantalla: { flex: 1, backgroundColor: colores.fondo },
  contenido: { padding: 16, gap: 12, paddingBottom: 32 },
  pie: { padding: 16, paddingTop: 8, gap: 8, backgroundColor: "rgba(243, 247, 248, 0.96)", borderTopWidth: 1, borderTopColor: colores.borde },
});
