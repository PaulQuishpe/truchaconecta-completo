/**
 * Tarjeta de una venta de alevines con foto grande, talla, precio y barra de disponibles.
 * Al CRIADERO le muestra el botón «Reservar» en la misma tarjeta: no tiene que abrir el detalle.
 * (La tarjeta no es un botón entero, para no poner un botón dentro de otro.)
 */
import { Image, Pressable, StyleSheet, Text, View } from "react-native";

import { Boton } from "@/shared/components/Boton";
import { Barra } from "@/shared/components/Barra";
import { Etiqueta } from "@/shared/components/Etiqueta";
import { Tarjeta } from "@/shared/components/Tarjeta";
import { fechaCorta, miles, precio } from "@/shared/formatos";
import { colores } from "@/shared/theme/colores";
import { imagenes } from "@/shared/theme/imagenes";

import type { Venta } from "../../domain/entities/Venta";
import { ilustracionDeVenta } from "../../domain/rules/ilustracion";

type Props = { venta: Venta; onPress: () => void; admin?: boolean; alReservar?: () => void };

export function VentaCard({ venta, onPress, admin = false, alReservar }: Props) {
  const agotada = venta.disponible < venta.cantidadMinima;
  return (
    <Tarjeta estilo={styles.tarjeta}>
      <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={`Ver venta ${venta.codigo}, alevines ${venta.talla}`}>
      <Image
        source={venta.foto ? { uri: venta.foto } : imagenes[ilustracionDeVenta(venta.producto, venta.talla)]}
        style={styles.foto}
        resizeMode="cover"
        accessibilityLabel={`Foto de ${venta.codigo}`}
      />
      <View style={styles.cuerpo}>
        <View style={styles.fila}>
          <Text style={styles.titulo} numberOfLines={1}>{venta.producto}</Text>
          <Etiqueta texto={venta.talla || "—"} tono="azul" />
        </View>
        <Text style={styles.sub}>
          {venta.codigo} · entrega tentativa {fechaCorta(venta.fechaEntrega)} · mínimo {miles(venta.cantidadMinima)}
        </Text>
        <Barra tramos={[{ valor: venta.reservado, color: colores.primario }]} total={venta.cantidadTotal} alto={8} />
        <View style={styles.fila}>
          <Text style={[styles.disponible, agotada && styles.agotada]}>
            {agotada ? "Agotada" : `${miles(venta.disponible)} de ${miles(venta.cantidadTotal)} disponibles`}
          </Text>
          <Text style={styles.precio}>
            {precio(venta.precioUnitario)}
            <Text style={styles.cu}> c/u</Text>
          </Text>
        </View>
        {admin ? (
          <View style={styles.fila}>
            <Etiqueta texto={venta.estado === "abierta" ? "Abierta" : "Terminada"} tono={venta.estado === "abierta" ? "verde" : "gris"} />
            <Text style={styles.sub}>{venta.importacion ? `${venta.importacion.codigo} · ${venta.importacion.pais}` : ""}</Text>
          </View>
        ) : null}
      </View>
      </Pressable>
      {alReservar ? (
        <View style={styles.acciones}>
          <View style={styles.flex}>
            <Boton compacto titulo="Ver detalle" variante="secundario" onPress={onPress} />
          </View>
          <View style={styles.flex}>
            <Boton compacto titulo="Reservar" variante="exito" onPress={alReservar} deshabilitado={agotada} />
          </View>
        </View>
      ) : null}
    </Tarjeta>
  );
}

const styles = StyleSheet.create({
  tarjeta: { padding: 0, overflow: "hidden", gap: 0 },
  foto: { width: "100%", height: 120, backgroundColor: "#D6E9EC" },
  cuerpo: { padding: 14, gap: 6 },
  acciones: { flexDirection: "row", gap: 10, paddingHorizontal: 14, paddingBottom: 14 },
  flex: { flex: 1 },
  fila: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 8 },
  titulo: { flex: 1, fontSize: 17, fontWeight: "900", color: colores.texto },
  sub: { fontSize: 13, color: colores.textoSuave, flexShrink: 1 },
  disponible: { fontSize: 14, fontWeight: "800", color: colores.exitoOscuro },
  agotada: { color: colores.error },
  precio: { fontSize: 19, fontWeight: "900", color: colores.primario },
  cu: { fontSize: 12, fontWeight: "700", color: colores.textoSuave },
});
