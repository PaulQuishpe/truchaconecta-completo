/** CRIADERO: bandeja de avisos (nuevas ventas, "Confirma tu reserva", pagos y entregas). */
import { useRouter } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { obtenerReservas } from "@/modules/reservas/composicion";
import { Cargando, ErrorConReintento, Vacio } from "@/shared/components/Estados";
import { Pantalla } from "@/shared/components/Pantalla";
import { useCarga } from "@/shared/hooks/useCarga";
import { colores } from "@/shared/theme/colores";
import { imagenes } from "@/shared/theme/imagenes";

import { marcarAvisoLeido, marcarTodosLeidos, obtenerAvisos } from "../../composicion";
import { agruparAvisos, type Aviso } from "../../domain/Aviso";
import { refrescarNoLeidos } from "../hooks/useNoLeidos";

const ICONO: Record<Aviso["tipo"], string> = { nueva_venta: "🐟", confirmar: "📅", reserva: "✅" };

function hora(iso: string): string {
  const d = new Date(iso);
  return `${d.getHours()}:${String(d.getMinutes()).padStart(2, "0")}`;
}

export function AvisosScreen() {
  const router = useRouter();
  const carga = useCarga(() => obtenerAvisos.ejecutar());
  const avisos = carga.datos?.avisos ?? [];

  async function abrir(a: Aviso) {
    if (!a.leido) {
      await marcarAvisoLeido.ejecutar(a.id).catch(() => undefined);
      refrescarNoLeidos();
      void carga.recargar();
    }
    if (a.tipo === "nueva_venta" && a.loteId) router.push({ pathname: "/ventas/[id]", params: { id: a.loteId } });
    else if (a.loteId) {
      // "Confirma tu reserva" o un pago/entrega: se abre MI reserva de esa venta.
      const mia = (await obtenerReservas.ejecutar().catch(() => [])).find((r) => r.loteId === a.loteId && r.estado !== "cancelada");
      if (mia && a.tipo === "confirmar" && mia.estado === "pendiente") router.push({ pathname: "/reservas/confirmar/[id]", params: { id: mia.id } });
      else if (mia) router.push({ pathname: "/reservas/[id]", params: { id: mia.id } });
      else router.push("/reservas");
    }
  }

  async function leerTodos() {
    await marcarTodosLeidos.ejecutar().catch(() => undefined);
    refrescarNoLeidos();
    await carga.recargar();
  }

  return (
    <Pantalla refrescando={carga.refrescando} alRefrescar={() => void carga.recargar()}>
      {(carga.datos?.noLeidos ?? 0) > 0 ? (
        <Pressable onPress={() => void leerTodos()} accessibilityRole="button" style={styles.leerTodos}>
          <Text style={styles.leerTodosTexto}>Marcar todos como leídos</Text>
        </Pressable>
      ) : null}
      {carga.cargando ? (
        <Cargando />
      ) : carga.error ? (
        <ErrorConReintento mensaje={carga.error} alReintentar={() => void carga.recargar()} />
      ) : avisos.length === 0 ? (
        <Vacio imagen={imagenes.ovaOjada} texto="Aún no tienes avisos. Aquí te contaremos cuando lleguen alevines nuevos y cuándo confirmar." />
      ) : (
        agruparAvisos(avisos).map((g) => (
          <View key={g.titulo} style={styles.grupo}>
            <Text style={styles.grupoTitulo}>{g.titulo.toUpperCase()}</Text>
            {g.avisos.map((a) => (
              <Pressable
                key={a.id}
                onPress={() => void abrir(a)}
                accessibilityRole="button"
                accessibilityLabel={`${a.leido ? "" : "Sin leer. "}${a.titulo}. ${a.cuerpo}`}
                style={({ pressed }) => [styles.aviso, !a.leido && styles.noLeido, pressed && styles.presionado]}
              >
                <View style={[styles.icono, a.tipo === "confirmar" && styles.iconoNaranja]}><Text style={styles.iconoTexto}>{ICONO[a.tipo]}</Text></View>
                <View style={styles.flex}>
                  <View style={styles.fila}>
                    <Text style={[styles.titulo, !a.leido && styles.tituloNoLeido]} numberOfLines={1}>{a.titulo}</Text>
                    <Text style={styles.hora}>{hora(a.creadoEn)}</Text>
                  </View>
                  <Text style={styles.cuerpo}>{a.cuerpo}</Text>
                  {a.tipo === "confirmar" && !a.leido ? <Text style={styles.accion}>Confirmar ahora ›</Text> : null}
                </View>
                {!a.leido ? <View style={styles.punto} /> : null}
              </Pressable>
            ))}
          </View>
        ))
      )}
    </Pantalla>
  );
}

const styles = StyleSheet.create({
  leerTodos: { alignSelf: "flex-end", padding: 8 },
  leerTodosTexto: { color: colores.primario, fontWeight: "800", fontSize: 14 },
  grupo: { gap: 8 },
  grupoTitulo: { fontSize: 13, fontWeight: "800", color: colores.textoSuave },
  aviso: { flexDirection: "row", gap: 12, backgroundColor: "#F8FBFB", borderWidth: 1, borderColor: "#E3ECEE", borderRadius: 18, padding: 12 },
  noLeido: { backgroundColor: "#FFFFFF", borderColor: colores.borde },
  presionado: { opacity: 0.8 },
  icono: { width: 44, height: 44, borderRadius: 14, backgroundColor: colores.infoFondo, alignItems: "center", justifyContent: "center" },
  iconoNaranja: { backgroundColor: "#FDE3C8" },
  iconoTexto: { fontSize: 20 },
  flex: { flex: 1, gap: 3 },
  fila: { flexDirection: "row", justifyContent: "space-between", gap: 8 },
  titulo: { flex: 1, fontSize: 15, fontWeight: "700", color: colores.texto },
  tituloNoLeido: { fontWeight: "900" },
  hora: { fontSize: 12, color: colores.textoSuave },
  cuerpo: { fontSize: 14, lineHeight: 19, color: "#2C434B" },
  accion: { fontSize: 14, fontWeight: "800", color: colores.primario, marginTop: 4 },
  punto: { width: 10, height: 10, borderRadius: 5, backgroundColor: "#C2410C", marginTop: 6 },
});
