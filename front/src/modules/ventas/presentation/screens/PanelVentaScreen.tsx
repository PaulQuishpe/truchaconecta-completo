/**
 * ADMINISTRADOR: panel de una venta.
 *  - Stock: confirmados / pendientes / libres.
 *  - ORDEN DE ENTREGA por prioridad (confirmados primero) con lo que recibe cada criadero:
 *    si por mortalidad se bajó la cantidad, se ve quién queda "parcial" o "sin stock".
 *  - Acciones de un toque en cada reserva: ✅ Entregada · 💵 Pagó todo · 📞 Llamar.
 */
import { useRouter } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { servicioCompartir } from "@/modules/perifericos/composicion";
import { mensajeDeVenta } from "@/modules/perifericos/domain/logica/formatoCompartir";
import { ordenDeEntrega } from "@/modules/reservas/composicion";
import type { FilaEntrega } from "@/modules/reservas/domain/entities/Reserva";
import { TEXTO_ESTADO } from "@/modules/reservas/domain/rules/reglasReserva";
import { AccionesRapidas } from "@/modules/reservas/presentation/components/AccionesRapidas";
import { Recuadro } from "@/shared/components/Aviso";
import { Barra } from "@/shared/components/Barra";
import { Boton } from "@/shared/components/Boton";
import { Cargando, ErrorConReintento, Vacio } from "@/shared/components/Estados";
import { Etiqueta, type TonoEtiqueta } from "@/shared/components/Etiqueta";
import { Pantalla } from "@/shared/components/Pantalla";
import { useAvisador } from "@/shared/components/Avisador";
import { avisar, confirmar } from "@/shared/dialogo";
import { Tarjeta } from "@/shared/components/Tarjeta";
import { mensajeDeError } from "@/shared/errores";
import { dinero, fechaCorta, miles } from "@/shared/formatos";
import { useCarga } from "@/shared/hooks/useCarga";
import { colores } from "@/shared/theme/colores";
import { imagenes } from "@/shared/theme/imagenes";

import { cerrarVenta, obtenerVenta } from "../../composicion";

const TONO: Record<string, TonoEtiqueta> = { pendiente: "naranja", confirmada: "verde", en_camino: "azul", entregada: "gris" };

function textoPago(f: FilaEntrega): { texto: string; color: string } {
  const r = f.reserva;
  if (r.saldo <= 0) return { texto: "Pagado completo ✓", color: colores.exitoOscuro };
  if (r.montoPagado > 0) return { texto: `Pagado ${dinero(r.montoPagado)} · saldo ${dinero(r.saldo)}`, color: colores.avisoTexto };
  return { texto: `Sin pagos · ${dinero(r.total)}`, color: colores.textoSuave };
}

export function PanelVentaScreen({ id }: { id: string }) {
  const router = useRouter();
  const { mostrar } = useAvisador();
  const carga = useCarga(async () => {
    const [venta, orden] = await Promise.all([obtenerVenta.ejecutar(id), ordenDeEntrega.ejecutar(id)]);
    return { venta, orden };
  }, [id]);

  if (carga.cargando) return <Cargando />;
  if (carga.error) return <Pantalla><ErrorConReintento mensaje={carga.error} alReintentar={() => void carga.recargar()} /></Pantalla>;
  const v = carga.datos?.venta;
  if (!v) return <Pantalla><Vacio texto="La venta no existe." /></Pantalla>;
  const filas = carga.datos?.orden.filas ?? [];
  const confirmados = filas.filter((f) => f.reserva.estado !== "pendiente").reduce((s, f) => s + f.reserva.cantidad, 0);
  const pendientes = filas.filter((f) => f.reserva.estado === "pendiente").reduce((s, f) => s + f.reserva.cantidad, 0);
  const faltan = filas.some((f) => f.cobertura !== "completa");

  async function alternarEstado() {
    const terminar = v!.estado === "abierta";
    const seguro = await confirmar(
      terminar ? "¿Terminar esta venta?" : "¿Volver a abrir la venta?",
      terminar
        ? `Ya no se podrá reservar. Los ${miles(v!.disponible)} alevines que nadie reservó vuelven a la importación para otra venta. Las reservas hechas se mantienen.`
        : "Los criaderos podrán volver a reservar.",
      { si: terminar ? "Sí, terminar" : "Sí, abrir" },
    );
    if (!seguro) return;
    try {
      await cerrarVenta.ejecutar(id, !terminar);
      mostrar(terminar ? "Venta terminada ✅" : "Venta abierta otra vez ✅");
      await carga.recargar();
    } catch (e) {
      avisar("No se pudo cambiar", mensajeDeError(e));
    }
  }

  return (
    <Pantalla
      refrescando={carga.refrescando}
      alRefrescar={() => void carga.recargar()}
      pie={
        <View style={styles.botones}>
          <View style={styles.flex}><Boton titulo="✏️ Editar" variante="secundario" onPress={() => router.push({ pathname: "/ventas/editar/[id]", params: { id } })} /></View>
          <View style={styles.flex}><Boton titulo={v.estado === "abierta" ? "🏁 Terminar venta" : "↺ Volver a abrir"} variante={v.estado === "abierta" ? "peligro" : "primario"} onPress={() => void alternarEstado()} /></View>
        </View>
      }
    >
      <View style={styles.fila}>
        <View style={styles.flex}>
          <Text style={styles.sub}>{v.codigo}{v.importacion ? ` · ${v.importacion.codigo} (${v.importacion.pais})` : ""}</Text>
          <Text style={styles.titulo} accessibilityRole="header">{v.producto} {v.talla}</Text>
        </View>
        <Etiqueta texto={`Entrega ${fechaCorta(v.fechaEntrega)}`} tono="azul" />
      </View>

      <Tarjeta>
        <View style={styles.fila}>
          <Text style={styles.subtitulo}>Stock de {miles(v.cantidadTotal)}</Text>
          <Etiqueta texto={v.estado === "abierta" ? "Abierta" : "Terminada"} tono={v.estado === "abierta" ? "verde" : "gris"} />
        </View>
        <Barra tramos={[{ valor: confirmados, color: colores.primario }, { valor: pendientes, color: colores.pendiente }]} total={Math.max(v.cantidadTotal, confirmados + pendientes)} alto={12} />
        <View style={styles.leyenda}>
          <Text style={styles.leyendaTexto}><Text style={{ color: colores.primario }}>■</Text> Confirmados {miles(confirmados)}</Text>
          <Text style={styles.leyendaTexto}><Text style={{ color: colores.pendiente }}>■</Text> Pendientes {miles(pendientes)}</Text>
          <Text style={styles.leyendaTexto}>Libres {miles(v.disponible)}</Text>
        </View>
        <Text style={styles.sub}>Confirmación desde el {fechaCorta(v.fechaConfirmacion)} (15 días antes) · mínimo {miles(v.cantidadMinima)}</Text>
      </Tarjeta>

      <View style={styles.fila}>
        <Text style={styles.subtitulo}>Orden de entrega</Text>
        <Text style={styles.sub}>confirmados primero</Text>
      </View>
      {filas.length === 0 ? <Vacio imagen={imagenes.alevines} texto="Todavía no hay reservas en esta venta." /> : null}
      {filas.map((f) => {
        const pago = textoPago(f);
        return (
          <Tarjeta key={f.reserva.id}>
            <Pressable style={styles.filaEntrega} onPress={() => router.push({ pathname: "/reservas/[id]", params: { id: f.reserva.id } })} accessibilityRole="button" accessibilityLabel={`Prioridad ${f.prioridad}, ${f.reserva.negocio}. Abrir reserva`}>
              <View style={styles.numero}><Text style={styles.numeroTexto}>#{f.prioridad}</Text></View>
              <View style={styles.flex}>
                <View style={styles.fila}>
                  <Text style={styles.nombre} numberOfLines={1}>{f.reserva.negocio || f.reserva.usuarioNombre}</Text>
                  <Etiqueta texto={f.reserva.estado === "pendiente" ? "Sin confirmar" : TEXTO_ESTADO[f.reserva.estado]} tono={TONO[f.reserva.estado] ?? "gris"} />
                </View>
                <Text style={styles.sub}>
                  {miles(f.reserva.cantidad)} alevines · {f.reserva.formaEntrega === "retiro" ? "retiro en punto" : f.reserva.formaEntrega === "domicilio" ? "en su criadero" : "falta confirmar"}
                </Text>
                {f.cobertura !== "completa" ? (
                  <Text style={styles.falta}>{f.cobertura === "parcial" ? `Recibe solo ${miles(f.asignado)} (mortalidad)` : "Sin alevines por mortalidad"}</Text>
                ) : null}
                <Text style={[styles.pago, { color: pago.color }]}>{pago.texto}</Text>
              </View>
            </Pressable>
            <AccionesRapidas reserva={f.reserva} alCambiar={() => void carga.recargar()} />
          </Tarjeta>
        );
      })}
      {faltan ? (
        <Recuadro icono="⚠️" tono="atencion">Por mortalidad no alcanzan los alevines para todos: se cubre primero a los confirmados, en el orden en que confirmaron.</Recuadro>
      ) : filas.length > 0 ? (
        <Recuadro icono="ℹ️">Usa los botones de cada reserva, o tócala para ver todo (pagos parciales, «En camino», comprobante).</Recuadro>
      ) : null}
      <Boton titulo="📤 Compartir venta (QR / enlace)" variante="secundario" onPress={() => void servicioCompartir.compartir(mensajeDeVenta(v))} />
    </Pantalla>
  );
}

const styles = StyleSheet.create({
  fila: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 8 },
  flex: { flex: 1 },
  botones: { flexDirection: "row", gap: 10 },
  titulo: { fontSize: 23, fontWeight: "900", color: colores.texto },
  subtitulo: { fontSize: 15, fontWeight: "900", color: colores.texto },
  sub: { fontSize: 13, color: colores.textoSuave },
  leyenda: { flexDirection: "row", justifyContent: "space-between", flexWrap: "wrap", gap: 6 },
  leyendaTexto: { fontSize: 12, color: colores.texto },
  filaEntrega: { flexDirection: "row", gap: 10 },
  numero: { width: 36, height: 36, borderRadius: 10, backgroundColor: colores.primario, alignItems: "center", justifyContent: "center" },
  numeroTexto: { color: "#FFFFFF", fontWeight: "900" },
  nombre: { flex: 1, fontSize: 15, fontWeight: "900", color: colores.texto },
  falta: { fontSize: 13, fontWeight: "800", color: colores.error },
  pago: { fontSize: 13, fontWeight: "800" },
});
