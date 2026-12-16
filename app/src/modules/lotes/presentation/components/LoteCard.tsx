import { Image, Pressable, StyleSheet, Text, View } from "react-native";

import { servicioCompartir } from "@/modules/perifericos/composicion";
import { mensajeDeLote } from "@/modules/perifericos/domain/logica/formatoCompartir";
import { colores } from "@/shared/theme/colores";
import { imagenes } from "@/shared/theme/imagenes";

import type { Lote } from "../../domain/entities/Lote";

const ETIQUETA = {
  planificado: "Planificado",
  en_transito: "En tránsito",
  recibido: "Recibido",
  distribuido: "Distribuido",
} as const;

type Props = { lote: Lote; onPress: () => void };

export function LoteCard({ lote, onPress }: Props) {
  const agotado = lote.disponible <= 0;
  return (
    <View style={styles.tarjeta}>
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        style={({ pressed }) => [
          styles.contenido,
          pressed && styles.presionado,
        ]}
      >
        {/* Semana 7: miniatura de la foto del lote */}
        {lote.foto ? (
          <Image
            source={{ uri: lote.foto }}
            style={styles.miniatura}
            accessibilityLabel={`Foto de ${lote.codigo}`}
          />
        ) : (
          // Sin foto propia: se muestra la ilustración de la trucha.
          <View style={[styles.miniatura, styles.sinFoto]}>
            <Image
              source={imagenes.trucha}
              style={styles.sinFotoImagen}
              resizeMode="contain"
            />
          </View>
        )}
        <View style={styles.datos}>
          <View style={styles.fila}>
            <Text style={styles.codigo}>{lote.codigo}</Text>
            <Text style={[styles.estado, agotado && styles.agotado]}>
              {agotado ? "Agotado" : ETIQUETA[lote.estado]}
            </Text>
          </View>
          <Text style={styles.producto}>{lote.producto}</Text>
          <Text style={styles.detalle}>
            Importación: {lote.fechaImportacion}
          </Text>
          <Text style={styles.detalle}>
            Llegada estimada: {lote.fechaLlegadaEstimada}
          </Text>
          <Text style={styles.disponible}>
            Disponible: {lote.disponible.toLocaleString("es")} de{" "}
            {lote.cantidadTotal.toLocaleString("es")} · $
            {lote.precioUnitario.toFixed(3)} c/u
          </Text>
        </View>
      </Pressable>
      {/* Semana 7: menú Compartir del sistema (hermano de la tarjeta, no dentro de ella) */}
      <Pressable
        onPress={() => void servicioCompartir.compartir(mensajeDeLote(lote))}
        accessibilityRole="button"
        accessibilityLabel={`Compartir ${lote.codigo}`}
        style={styles.compartir}
        hitSlop={8}
      >
        <Text style={styles.compartirTexto}>Compartir</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  tarjeta: {
    backgroundColor: colores.superficie,
    borderRadius: 16,
    shadowColor: "#0B3B47",
    shadowOpacity: 0.1,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 2,
    borderWidth: 1,
    borderColor: colores.borde,
    padding: 16,
    gap: 8,
  },
  presionado: { opacity: 0.7 },
  contenido: { flexDirection: "row", gap: 12 },
  miniatura: {
    width: 76,
    height: 76,
    borderRadius: 12,
    backgroundColor: "#E3F3F5",
  },
  sinFoto: {
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: colores.borde,
  },
  sinFotoImagen: { width: 70, height: 40 },
  datos: { flex: 1, gap: 3 },
  fila: { flexDirection: "row", justifyContent: "space-between" },
  codigo: { fontSize: 18, fontWeight: "700", color: colores.texto },
  estado: { fontSize: 12, fontWeight: "700", color: colores.primario },
  agotado: { color: colores.error },
  producto: { fontSize: 15, color: colores.texto },
  detalle: { fontSize: 13, color: colores.textoSuave },
  disponible: {
    fontSize: 14,
    fontWeight: "600",
    color: colores.exito,
    marginTop: 4,
  },
  compartir: {
    alignSelf: "flex-end",
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colores.primario,
  },
  compartirTexto: { color: colores.primario, fontSize: 13, fontWeight: "600" },
});
