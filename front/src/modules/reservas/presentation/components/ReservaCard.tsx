import { Pressable, StyleSheet, Text, View } from "react-native";

import { servicioCompartir } from "@/modules/perifericos/composicion";
import { mensajeDeReserva } from "@/modules/perifericos/domain/logica/formatoCompartir";
import { colores } from "@/shared/theme/colores";

import type { Reserva } from "../../domain/entities/Reserva";
import { ETIQUETA_ESTADO, ETIQUETA_PAGO } from "../etiquetas";

type Props = { reserva: Reserva; esAdmin: boolean; onPress: () => void };

export function ReservaCard({ reserva, esAdmin, onPress }: Props) {
  return (
    <View style={styles.tarjeta}>
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        style={({ pressed }) => [styles.cuerpo, pressed && styles.presionado]}
      >
        <View style={styles.fila}>
          <Text style={styles.codigo}>{reserva.loteCodigo}</Text>
          <Text
            style={[
              styles.estado,
              reserva.estado === "cancelada" && styles.cancelada,
            ]}
          >
            {ETIQUETA_ESTADO[reserva.estado]}
          </Text>
        </View>
        {esAdmin ? (
          <Text style={styles.detalle}>
            {reserva.usuarioNombre}
            {reserva.negocio ? ` · ${reserva.negocio}` : ""}
          </Text>
        ) : null}
        <Text style={styles.texto}>
          {reserva.cantidad.toLocaleString("es")} ovas · Total $
          {reserva.total.toFixed(2)}
        </Text>
        <Text style={styles.detalle}>
          Pago: {ETIQUETA_PAGO[reserva.metodoPago]}
          {reserva.metodoPago !== "efectivo"
            ? reserva.comprobantePath
              ? " · con comprobante"
              : " · sin comprobante"
            : ""}
          {reserva.requiereFactura ? " · con factura" : ""}
        </Text>
        <Text style={styles.detalle}>
          Entrega: {reserva.fechaEntregaEstimada ?? "por definir"} ·{" "}
          {reserva.ubicacionEntrega}
        </Text>
      </Pressable>
      {/* Semana 7: compartir con el enlace a Google Maps del punto de entrega */}
      <Pressable
        onPress={() =>
          void servicioCompartir.compartir(
            mensajeDeReserva({
              ...reserva,
              latitud: reserva.latitud ?? null,
              longitud: reserva.longitud ?? null,
            }),
          )
        }
        accessibilityRole="button"
        accessibilityLabel="Compartir reserva"
        style={styles.compartir}
        hitSlop={8}
      >
        <Text style={styles.compartirTexto}>
          Compartir{reserva.latitud != null ? " 📍" : ""}
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  tarjeta: {
    shadowColor: "#0B3B47",
    shadowOpacity: 0.1,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 2,
    backgroundColor: colores.superficie,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colores.borde,
    padding: 16,
    gap: 3,
  },
  presionado: { opacity: 0.7 },
  cuerpo: { gap: 4 },
  fila: { flexDirection: "row", justifyContent: "space-between" },
  codigo: { fontSize: 18, fontWeight: "700", color: colores.texto },
  estado: { fontSize: 12, fontWeight: "700", color: colores.primario },
  cancelada: { color: colores.error },
  texto: { fontSize: 15, color: colores.texto },
  detalle: { fontSize: 13, color: colores.textoSuave },
  compartir: {
    alignSelf: "flex-end",
    marginTop: 6,
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colores.primario,
  },
  compartirTexto: { color: colores.primario, fontSize: 13, fontWeight: "600" },
});
