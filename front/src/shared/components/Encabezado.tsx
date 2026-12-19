/**
 * Encabezado con imagen para las pantallas.
 *  - variante "banner": la imagen ocupa todo el fondo y el texto va en blanco encima.
 *  - variante "tarjeta": tarjeta blanca con la ilustración a un lado y el texto al otro.
 */
import type { ReactNode } from "react";
import { Image, ImageBackground, type ImageSourcePropType, StyleSheet, Text, View } from "react-native";

import { colores } from "../theme/colores";

type Props = {
  imagen: ImageSourcePropType;
  titulo: string;
  subtitulo?: string;
  variante?: "banner" | "tarjeta";
  alto?: number;
  children?: ReactNode;
};

export function Encabezado({ imagen, titulo, subtitulo, variante = "tarjeta", alto, children }: Props) {
  if (variante === "banner") {
    return (
      <ImageBackground
        source={imagen}
        style={[styles.banner, { height: alto ?? 130 }]}
        imageStyle={styles.bannerImagen}
        resizeMode="cover"
        accessibilityRole="header"
      >
        <View style={styles.bannerVelo}>
          <Text style={styles.bannerTitulo}>{titulo}</Text>
          {subtitulo ? <Text style={styles.bannerSubtitulo}>{subtitulo}</Text> : null}
          {children}
        </View>
      </ImageBackground>
    );
  }
  return (
    <View style={styles.tarjeta} accessibilityRole="header">
      <Image source={imagen} style={[styles.ilustracion, { height: alto ?? 78 }]} resizeMode="contain" />
      <View style={styles.textos}>
        <Text style={styles.titulo}>{titulo}</Text>
        {subtitulo ? <Text style={styles.subtitulo}>{subtitulo}</Text> : null}
        {children}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: { width: "100%", justifyContent: "flex-end" },
  bannerImagen: { borderRadius: 16 },
  bannerVelo: {
    // Franja oscura translúcida abajo: el texto blanco se lee sobre cualquier imagen.
    backgroundColor: "rgba(6, 45, 55, 0.45)",
    borderBottomLeftRadius: 16,
    borderBottomRightRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 10,
    gap: 2,
  },
  bannerTitulo: { color: "#FFFFFF", fontSize: 19, fontWeight: "800" },
  bannerSubtitulo: { color: "rgba(255,255,255,0.92)", fontSize: 13 },
  tarjeta: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: colores.superficie,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colores.borde,
    padding: 12,
  },
  ilustracion: { width: 110 },
  textos: { flex: 1, gap: 2 },
  titulo: { fontSize: 18, fontWeight: "800", color: colores.primarioOscuro },
  subtitulo: { fontSize: 13, color: colores.textoSuave },
});
