/**
 * COMPONENTE: foto con dos botones (cámara y galería).
 * La foto NO se sube al elegirla: queda pendiente y se envía al pulsar "Guardar".
 */
import { useState } from "react";
import { Image, Linking, StyleSheet, Text, View } from "react-native";

import { Boton } from "@/shared/components/Boton";
import { colores } from "@/shared/theme/colores";
import { imagenes } from "@/shared/theme/imagenes";

import { servicioFotos, type ServicioFotosContrato } from "../../composicion";
import type { OrigenFoto } from "../../application/servicios/ServicioFotos";
import { ErrorPeriferico } from "../../domain/errores";
import type { FotoElegida } from "../../domain/ports";

type Props = {
  etiqueta: string;
  /** URI local (foto recién elegida) o URL de la foto guardada en el servidor. */
  uri: string | null;
  alElegir: (foto: FotoElegida) => void;
  error?: string;
  servicio?: ServicioFotosContrato;
};

export function PanelFoto({ etiqueta, uri, alElegir, error, servicio = servicioFotos }: Props) {
  const [problema, setProblema] = useState<string | null>(null);
  const [irAjustes, setIrAjustes] = useState(false);

  async function elegir(origen: OrigenFoto) {
    setProblema(null);
    setIrAjustes(false);
    try {
      const foto = await servicio.elegir(origen);
      if (foto) alElegir(foto);
    } catch (e) {
      setProblema((e as Error).message);
      setIrAjustes(e instanceof ErrorPeriferico && e.irAjustes);
    }
  }

  return (
    <View style={styles.bloque}>
      <Text style={styles.etiqueta}>{etiqueta}</Text>
      {uri ? (
        <Image source={{ uri }} style={styles.foto} resizeMode="cover" accessibilityLabel={etiqueta} />
      ) : (
        <View style={styles.sinFoto}>
          <Image source={imagenes.trucha} style={styles.sinFotoImagen} resizeMode="contain" />
          <Text style={styles.vacio}>Sin foto todavía: toma una o elígela de la galería.</Text>
        </View>
      )}
      <View style={styles.fila}>
        <View style={styles.mitad}>
          <Boton titulo="Tomar foto" variante="borde" onPress={() => void elegir("camara")} />
        </View>
        <View style={styles.mitad}>
          <Boton titulo="Elegir de galería" variante="borde" onPress={() => void elegir("galeria")} />
        </View>
      </View>
      {problema || error ? <Text style={styles.error}>{problema ?? error}</Text> : null}
      {irAjustes ? <Boton titulo="Abrir Ajustes" variante="borde" onPress={() => void Linking.openSettings()} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  bloque: { gap: 10, backgroundColor: colores.superficie, borderWidth: 1, borderColor: colores.borde, borderRadius: 12, padding: 14 },
  etiqueta: { fontSize: 14, fontWeight: "600", color: colores.texto },
  foto: { width: "100%", height: 180, borderRadius: 8, backgroundColor: "#EEF2F4" },
  vacio: { fontSize: 13, color: colores.textoSuave, textAlign: "center" },
  sinFoto: { alignItems: "center", gap: 6, paddingVertical: 8, borderRadius: 8, backgroundColor: "#EAF6F8" },
  sinFotoImagen: { width: 200, height: 90, opacity: 0.55 },
  fila: { flexDirection: "row", gap: 10 },
  mitad: { flex: 1 },
  error: { color: colores.error, fontSize: 14 },
});
