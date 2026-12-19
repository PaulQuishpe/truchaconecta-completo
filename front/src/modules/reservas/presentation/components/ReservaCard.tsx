/** Tarjeta de una reserva: cantidad, total, avance, prioridad y pago. */
import { useRouter } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { Barra } from "@/shared/components/Barra";
import { Tarjeta } from "@/shared/components/Tarjeta";
import { dinero, diasHasta, fechaCorta, miles } from "@/shared/formatos";
import { colores } from "@/shared/theme/colores";

import type { Reserva } from "../../domain/entities/Reserva";
import { debeConfirmar } from "../../domain/rules/reglasReserva";
import { LineaAvance } from "./LineaAvance";

export function ReservaCard({ reserva: r }: { reserva: Reserva }) {
  const router = useRouter();
  const abrir = () => router.push({ pathname: "/reservas/[id]", params: { id: r.id } });
  const confirmar = () => router.push({ pathname: "/reservas/confirmar/[id]", params: { id: r.id } });
  const faltanParaConfirmar = diasHasta(r.fechaConfirmacion);
  return (
    // La tarjeta NO es un botón entero: así el botón "Confirmar" no queda dentro de otro botón.
    <Tarjeta>
      <Pressable onPress={abrir} accessibilityRole="button" accessibilityLabel={`Ver reserva ${r.loteCodigo}, ${miles(r.cantidad)} alevines`} style={styles.cabecera}>
        <View style={styles.fila}>
          <Text style={styles.titulo}>{miles(r.cantidad)} alevines {r.talla}</Text>
          <Text style={styles.total}>{dinero(r.total)}</Text>
        </View>
        <Text style={styles.sub}>{r.loteCodigo} · entrega {fechaCorta(r.fechaEntregaEstimada ?? r.fechaEntregaVenta)} · ver detalle ›</Text>
        <LineaAvance estado={r.estado} />
      </Pressable>
      {r.estado === "pendiente" ? (
        <View style={styles.aviso}>
          <Text style={styles.avisoTexto}>
            {debeConfirmar(r)
              ? "Ya puedes confirmar: hazlo pronto para no perder prioridad"
              : `Te pediremos confirmar en ${faltanParaConfirmar} días (${fechaCorta(r.fechaConfirmacion)})`}
          </Text>
          <Pressable onPress={confirmar} style={styles.botonConfirmar} accessibilityRole="button">
            <Text style={styles.botonTexto}>{debeConfirmar(r) ? "Confirmar ahora" : "Confirmar ya"}</Text>
          </Pressable>
        </View>
      ) : null}
      {r.prioridad && r.estado !== "pendiente" ? (
        <View style={styles.prioridad}>
          <Text style={styles.prioridadTexto}>Prioridad #{r.prioridad} en la entrega</Text>
          <Text style={styles.prioridadTexto}>{r.formaEntrega === "retiro" ? "Retiro en punto" : "En mi criadero"}</Text>
        </View>
      ) : null}
      {r.estado !== "pendiente" && r.estado !== "cancelada" ? (
        <View style={styles.pago}>
          <Barra tramos={[{ valor: r.montoPagado, color: colores.exito }]} total={r.total} alto={8} />
          <View style={styles.fila}>
            <Text style={styles.pagado}>Pagado {dinero(r.montoPagado)}</Text>
            <Text style={styles.sub}>{r.saldo > 0 ? `Saldo ${dinero(r.saldo)}` : "Sin saldo"}</Text>
          </View>
        </View>
      ) : null}
    </Tarjeta>
  );
}

const styles = StyleSheet.create({
  cabecera: { gap: 6 },
  fila: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 8 },
  titulo: { flex: 1, fontSize: 16, fontWeight: "900", color: colores.texto },
  total: { fontSize: 17, fontWeight: "900", color: colores.primario },
  sub: { fontSize: 13, color: colores.textoSuave },
  aviso: { flexDirection: "row", alignItems: "center", gap: 8, backgroundColor: colores.avisoFondo, borderRadius: 12, padding: 8 },
  avisoTexto: { flex: 1, fontSize: 13, fontWeight: "700", color: colores.avisoTexto },
  botonConfirmar: { backgroundColor: colores.botonNaranja, borderRadius: 10, paddingHorizontal: 12, minHeight: 40, justifyContent: "center" },
  botonTexto: { color: "#FFFFFF", fontWeight: "800" },
  prioridad: { flexDirection: "row", justifyContent: "space-between", backgroundColor: colores.infoFondo, borderRadius: 12, padding: 8 },
  prioridadTexto: { fontSize: 13, fontWeight: "800", color: colores.infoTexto },
  pago: { gap: 4 },
  pagado: { fontSize: 13, fontWeight: "800", color: colores.exitoOscuro },
});
