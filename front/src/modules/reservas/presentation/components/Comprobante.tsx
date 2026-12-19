/**
 * Comprobante de pago: tomar o elegir la foto y subirla al servidor (carpeta privada).
 * Si ya existe, se puede ver con un enlace temporal (vale 1 hora).
 */
import { useState } from "react";
import { Image, Linking, StyleSheet, Text, View } from "react-native";

import { haptico, servicioFotos } from "@/modules/perifericos/composicion";
import { ErrorPeriferico } from "@/modules/perifericos/domain/errores";
import { Boton } from "@/shared/components/Boton";
import { mensajeDeError } from "@/shared/errores";
import { colores } from "@/shared/theme/colores";

import { adjuntarComprobante, verComprobante } from "../../composicion";
import type { Reserva } from "../../domain/entities/Reserva";

type Props = { reserva: Reserva; alCambiar: (r: Reserva) => void; puedeAdjuntar: boolean; error?: string };

export function Comprobante({ reserva, alCambiar, puedeAdjuntar, error }: Props) {
  const [subiendo, setSubiendo] = useState(false);
  const [problema, setProblema] = useState<string | null>(null);
  const [irAjustes, setIrAjustes] = useState(false);
  const [vista, setVista] = useState<string | null>(null);

  async function adjuntar(origen: "camara" | "galeria") {
    setProblema(null);
    setIrAjustes(false);
    try {
      const foto = await servicioFotos.elegir(origen);
      if (!foto?.base64) return;
      setSubiendo(true);
      const r = await adjuntarComprobante.ejecutar(reserva.id, { base64: foto.base64, tipo: foto.tipo });
      setVista(foto.uri);
      void haptico.exito();
      alCambiar(r);
    } catch (e) {
      setProblema(mensajeDeError(e));
      setIrAjustes(e instanceof ErrorPeriferico && e.irAjustes);
      void haptico.error();
    } finally {
      setSubiendo(false);
    }
  }

  async function ver() {
    if (!reserva.comprobantePath) return;
    try {
      setVista(await verComprobante.ejecutar(reserva.comprobantePath));
    } catch (e) {
      setProblema(mensajeDeError(e));
    }
  }

  return (
    <View style={styles.bloque}>
      <Text style={styles.titulo}>Comprobante de pago</Text>
      <Text style={reserva.comprobantePath ? styles.ok : styles.sub}>
        {reserva.comprobantePath ? "Comprobante adjunto ✓" : "Sin comprobante todavía"}
      </Text>
      {vista ? <Image source={{ uri: vista }} style={styles.imagen} resizeMode="contain" accessibilityLabel="Comprobante de pago" /> : null}
      {reserva.comprobantePath && !vista ? <Boton titulo="Ver comprobante" variante="borde" onPress={() => void ver()} /> : null}
      {puedeAdjuntar ? (
        <View style={styles.fila}>
          <View style={styles.flex}><Boton titulo="Tomar foto" variante="borde" onPress={() => void adjuntar("camara")} cargando={subiendo} /></View>
          <View style={styles.flex}><Boton titulo="De la galería" variante="borde" onPress={() => void adjuntar("galeria")} cargando={subiendo} /></View>
        </View>
      ) : null}
      {problema || error ? <Text style={styles.error}>{problema ?? error}</Text> : null}
      {irAjustes ? <Boton titulo="Abrir Ajustes" variante="borde" onPress={() => void Linking.openSettings()} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  bloque: { gap: 8, backgroundColor: colores.superficie, borderWidth: 1, borderColor: colores.borde, borderRadius: 16, padding: 14 },
  titulo: { fontSize: 15, fontWeight: "900", color: colores.texto },
  sub: { fontSize: 13, color: colores.textoSuave },
  ok: { fontSize: 14, fontWeight: "800", color: colores.exitoOscuro },
  imagen: { width: "100%", height: 200, borderRadius: 10, backgroundColor: "#EEF2F4" },
  fila: { flexDirection: "row", gap: 10 },
  flex: { flex: 1 },
  error: { color: colores.error, fontSize: 14 },
});
