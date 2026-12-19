/**
 * BOTÓN de la app. El COLOR dice qué hace (ver colores.ts):
 *   primario (azul)  · exito (verde) · aviso (naranja) · secundario (celeste) · peligro (rojo)
 * Si está deshabilitado se ve gris y muestra DEBAJO el motivo: nunca un botón que "no hace nada".
 */
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";

import { colores } from "../theme/colores";

export type VarianteBoton = "primario" | "exito" | "aviso" | "secundario" | "peligro" | "borde";

type Props = {
  titulo: string;
  onPress: () => void;
  variante?: VarianteBoton;
  cargando?: boolean;
  /** true = gris y sin acción; muestra «motivo» debajo. */
  deshabilitado?: boolean;
  motivo?: string;
  /** Más bajo, para filas con varios botones. */
  compacto?: boolean;
};

const FONDO: Record<Exclude<VarianteBoton, "borde">, string> = {
  primario: colores.botonAzul,
  exito: colores.botonVerde,
  aviso: colores.botonNaranja,
  secundario: colores.botonCelesteFondo,
  peligro: colores.botonRojo,
};

export function Boton({ titulo, onPress, variante = "primario", cargando = false, deshabilitado = false, motivo, compacto = false }: Props) {
  const tipo = variante === "borde" ? "secundario" : variante;
  const claro = tipo === "secundario";
  const apagado = deshabilitado && !cargando;
  return (
    <View style={styles.envoltura}>
      <Pressable
        onPress={onPress}
        disabled={cargando || apagado}
        accessibilityRole="button"
        accessibilityLabel={titulo}
        accessibilityState={{ disabled: apagado, busy: cargando }}
        accessibilityHint={apagado ? motivo : undefined}
        style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => [
          styles.boton,
          compacto && styles.compacto,
          { backgroundColor: apagado ? colores.botonApagadoFondo : FONDO[tipo] },
          claro && !apagado && styles.borde,
          apagado && styles.sinSombra,
          (pressed || cargando) && styles.presionado,
          hovered && !apagado && styles.encima,
        ]}
      >
        {cargando ? (
          <ActivityIndicator color={claro ? colores.botonCelesteTexto : colores.sobrePrimario} />
        ) : (
          <Text style={[styles.texto, compacto && styles.textoCompacto, { color: apagado ? colores.botonApagadoTexto : claro ? colores.botonCelesteTexto : colores.sobrePrimario }]}>
            {titulo}
          </Text>
        )}
      </Pressable>
      {apagado && motivo ? <Text style={styles.motivo}>{motivo}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  envoltura: { gap: 4 },
  boton: {
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 12,
    alignItems: "center",
    justifyContent: "center",
    minHeight: 50,
    // Sombra suave: el botón "flota" sobre el fondo de agua.
    shadowColor: "#0B3B47",
    shadowOpacity: 0.18,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
    elevation: 2,
  },
  compacto: { paddingVertical: 8, minHeight: 40, borderRadius: 10 },
  borde: { borderWidth: 1.5, borderColor: colores.botonCelesteBorde, shadowOpacity: 0.08, elevation: 0 },
  sinSombra: { shadowOpacity: 0, elevation: 0 },
  presionado: { opacity: 0.7 },
  encima: { opacity: 0.9 },
  texto: { fontSize: 16, fontWeight: "700", textAlign: "center" },
  textoCompacto: { fontSize: 14 },
  motivo: { fontSize: 13, color: colores.textoSuave, textAlign: "center" },
});
