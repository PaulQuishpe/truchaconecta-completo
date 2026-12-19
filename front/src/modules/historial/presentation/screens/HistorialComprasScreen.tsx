/** CRIADERO: historial de compras entregadas y totales del año. */
import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";

import { Chips } from "@/shared/components/Chips";
import { Cargando, ErrorConReintento, Vacio } from "@/shared/components/Estados";
import { Pantalla } from "@/shared/components/Pantalla";
import { Tarjeta } from "@/shared/components/Tarjeta";
import { dinero, fechaCorta, miles } from "@/shared/formatos";
import { useCarga } from "@/shared/hooks/useCarga";
import { colores } from "@/shared/theme/colores";
import { imagenes } from "@/shared/theme/imagenes";

import { obtenerHistorialCompras } from "../../composicion";

const ANIO = new Date().getFullYear();

export function HistorialComprasScreen() {
  const [anio, setAnio] = useState(ANIO);
  const carga = useCarga(() => obtenerHistorialCompras.ejecutar(anio), [anio]);
  const h = carga.datos;

  return (
    <Pantalla refrescando={carga.refrescando} alRefrescar={() => void carga.recargar()}>
      <Chips opciones={[ANIO, ANIO - 1, ANIO - 2].map((a) => ({ valor: String(a), texto: String(a) }))} valor={String(anio)} onChange={(v) => setAnio(Number(v))} />
      {carga.cargando ? (
        <Cargando />
      ) : carga.error || !h ? (
        <ErrorConReintento mensaje={carga.error ?? "Sin datos"} alReintentar={() => void carga.recargar()} />
      ) : (
        <>
          <View style={styles.totales} accessibilityLabel={`Totales de ${anio}: ${h.alevines} alevines, ${dinero(h.gastado)}`}>
            <Text style={styles.totalesTitulo}>Totales de {anio}</Text>
            <View style={styles.fila}>
              <View style={styles.flex}>
                <Text style={styles.grande}>{miles(h.alevines)}</Text>
                <Text style={styles.claro}>alevines comprados</Text>
              </View>
              <View style={styles.flex}>
                <Text style={styles.grande}>{dinero(h.gastado)}</Text>
                <Text style={styles.claro}>en {h.compras.length} {h.compras.length === 1 ? "compra" : "compras"}</Text>
              </View>
            </View>
          </View>
          <Text style={styles.subtitulo}>Compras entregadas</Text>
          {h.compras.length === 0 ? <Vacio imagen={imagenes.alevines} texto={`No tienes compras entregadas en ${anio}.`} /> : null}
          {h.compras.map((c) => (
            <Tarjeta key={c.id} estilo={styles.compra}>
              <View style={styles.check}><Text style={styles.checkTexto}>✓</Text></View>
              <View style={styles.flex}>
                <Text style={styles.titulo}>{miles(c.cantidad)} alevines · {c.talla}</Text>
                <Text style={styles.sub}>Entregado el {fechaCorta(c.entregadaEn)} · {c.loteCodigo}</Text>
              </View>
              <Text style={styles.monto}>{dinero(c.total)}</Text>
            </Tarjeta>
          ))}
        </>
      )}
    </Pantalla>
  );
}

const styles = StyleSheet.create({
  totales: { backgroundColor: colores.primario, borderRadius: 20, padding: 16, gap: 10 },
  totalesTitulo: { color: "#D5ECF1", fontSize: 14, fontWeight: "800" },
  fila: { flexDirection: "row", gap: 10 },
  flex: { flex: 1 },
  grande: { color: "#FFFFFF", fontSize: 26, fontWeight: "900" },
  claro: { color: "#D5ECF1", fontSize: 13 },
  subtitulo: { fontSize: 15, fontWeight: "900", color: colores.texto },
  compra: { flexDirection: "row", alignItems: "center", gap: 12 },
  check: { width: 44, height: 44, borderRadius: 14, backgroundColor: "#E3F1E4", alignItems: "center", justifyContent: "center" },
  checkTexto: { color: colores.exitoOscuro, fontSize: 20, fontWeight: "900" },
  titulo: { fontSize: 15, fontWeight: "900", color: colores.texto },
  sub: { fontSize: 12, color: colores.textoSuave },
  monto: { fontSize: 15, fontWeight: "900", color: colores.primario },
});
