/**
 * Detalle de una reserva (los dos roles).
 *  - Criadero (CRUD de SU reserva): ver, cambiar la cantidad (antes de confirmar), confirmar,
 *    cancelar (reservada o confirmada; ya no cuando va en camino), comprobante, compartir ubicación.
 *  - Administrador: registrar pagos y marcar "En camino" / "Entregada". NO cancela: eso es del criadero.
 */
import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { StyleSheet, Text, View } from "react-native";

import { useAuth } from "@/modules/auth/presentation/AuthContext";
import { haptico, servicioCompartir } from "@/modules/perifericos/composicion";
import { mensajeDeReserva } from "@/modules/perifericos/domain/logica/formatoCompartir";
import { obtenerVenta } from "@/modules/ventas/composicion";
import { Recuadro } from "@/shared/components/Aviso";
import { useAvisador } from "@/shared/components/Avisador";
import { confirmar } from "@/shared/dialogo";
import { Barra } from "@/shared/components/Barra";
import { Boton } from "@/shared/components/Boton";
import { CampoTexto } from "@/shared/components/CampoTexto";
import { Dato, FilaDatos } from "@/shared/components/Dato";
import { Cargando, ErrorConReintento, Vacio } from "@/shared/components/Estados";
import { Etiqueta } from "@/shared/components/Etiqueta";
import { Pantalla } from "@/shared/components/Pantalla";
import { Tarjeta } from "@/shared/components/Tarjeta";
import { mensajeDeError } from "@/shared/errores";
import { dinero, fechaCorta, leerMonto, miles } from "@/shared/formatos";
import { useCarga } from "@/shared/hooks/useCarga";
import { colores } from "@/shared/theme/colores";

import { cambiarCantidad, cambiarEstado, cancelarReserva, obtenerReserva, registrarPago } from "../../composicion";
import type { EstadoReserva, Reserva } from "../../domain/entities/Reserva";
import { PAGOS, puedeCancelar, puedeModificar, TEXTO_ESTADO } from "../../domain/rules/reglasReserva";
import { Comprobante } from "../components/Comprobante";
import { LineaAvance } from "../components/LineaAvance";

export function DetalleReservaScreen({ id }: { id: string }) {
  const router = useRouter();
  const { esAdmin } = useAuth();
  const { mostrar } = useAvisador();
  const carga = useCarga(() => obtenerReserva.ejecutar(id), [id]);
  const [r, setR] = useState<Reserva | null>(null);
  const [cantidad, setCantidad] = useState("");
  const [monto, setMonto] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);

  useEffect(() => {
    if (carga.datos) {
      setR(carga.datos);
      setCantidad(String(carga.datos.cantidad));
    }
  }, [carga.datos]);

  if (carga.cargando) return <Cargando />;
  if (carga.error) return <Pantalla><ErrorConReintento mensaje={carga.error} alReintentar={() => void carga.recargar()} /></Pantalla>;
  if (!r) return <Pantalla><Vacio texto="La reserva no existe o no es tuya." /></Pantalla>;

  async function ejecutar(accion: () => Promise<Reserva | void>, exito?: string) {
    setError(null);
    setOcupado(true);
    try {
      const nueva = await accion();
      if (nueva) setR(nueva);
      void haptico.exito();
      if (exito) mostrar(exito);
    } catch (e) {
      setError(mensajeDeError(e));
      void haptico.error();
    } finally {
      setOcupado(false);
    }
  }

  const guardarCantidad = () =>
    ejecutar(async () => {
      const venta = await obtenerVenta.ejecutar(r!.loteId);
      if (!venta) throw new Error("La venta ya no existe.");
      const res = await cambiarCantidad.ejecutar(r!, cantidad, venta.cantidadMinima, venta.disponible + r!.cantidad);
      if (!res.ok) throw new Error(res.errores.cantidad);
      return res.reserva;
    }, "Cantidad actualizada ✅");

  const cancelar = async () => {
    const extra = r.estado === "confirmada" ? " Perderás tu lugar en la entrega." + (r.montoPagado > 0 ? " Para la devolución de lo pagado, habla con el importador." : "") : "";
    const seguro = await confirmar("¿Cancelar la reserva?", `Los ${miles(r.cantidad)} alevines vuelven a quedar disponibles para otros criaderos.${extra}`, { si: "Sí, cancelar", no: "No", peligro: true });
    if (seguro) void ejecutar(() => cancelarReserva.ejecutar(r.id), "Reserva cancelada");
  };

  const pagar = () =>
    ejecutar(async () => {
      const res = await registrarPago.ejecutar(r!, leerMonto(monto));
      if (!res.ok) throw new Error(res.errores.monto);
      setMonto("");
      return res.reserva;
    }, "Pago registrado ✅");

  const MENSAJE: Partial<Record<EstadoReserva, [string, string, string]>> = {
    en_camino: ["¿Marcar «En camino»?", "Se avisará al criadero que sus alevines van en camino.", "Marcada en camino 🚚"],
    entregada: ["¿Marcar como entregada?", "Se avisará al criadero.", "Entregada ✅"],
  };
  const estado = async (nuevo: EstadoReserva) => {
    const [titulo, texto, exito] = MENSAJE[nuevo] ?? ["¿Cambiar el estado?", "", "Estado actualizado ✅"];
    if (await confirmar(titulo, texto, { si: "Sí", peligro: nuevo === "cancelada" })) void ejecutar(() => cambiarEstado.ejecutar(r.id, nuevo), exito);
  };
  const metodo = PAGOS.find((p) => p.valor === r.metodoPago);
  const editable = !esAdmin && puedeModificar(r);
  const cancelable = !esAdmin && puedeCancelar(r);

  return (
    <Pantalla refrescando={carga.refrescando} alRefrescar={() => void carga.recargar()}>
      <View style={styles.fila}>
        <View style={styles.flex}>
          <Text style={styles.sub}>{r.loteCodigo}{esAdmin ? ` · ${r.negocio || r.usuarioNombre}` : ""}</Text>
          <Text style={styles.titulo} accessibilityRole="header">{miles(r.cantidad)} alevines {r.talla}</Text>
        </View>
        <Etiqueta texto={TEXTO_ESTADO[r.estado]} tono={r.estado === "cancelada" ? "rojo" : r.estado === "pendiente" ? "naranja" : "verde"} />
      </View>
      <LineaAvance estado={r.estado} />
      {r.prioridad ? <Recuadro icono="🥇">Prioridad #{r.prioridad} en la entrega{r.estado === "pendiente" ? " (sube al confirmar)" : ""}.</Recuadro> : null}

      <FilaDatos>
        <Dato etiqueta="Total" valor={dinero(r.total)} color={colores.primario} />
        <Dato etiqueta="Pagado" valor={dinero(r.montoPagado)} nota={r.saldo > 0 ? `Saldo ${dinero(r.saldo)}` : "Sin saldo"} color={colores.exitoOscuro} />
      </FilaDatos>
      {r.estado !== "pendiente" && r.estado !== "cancelada" ? <Barra tramos={[{ valor: r.montoPagado, color: colores.exito }]} total={r.total} /> : null}

      <Tarjeta>
        <Text style={styles.subtitulo}>Entrega</Text>
        <Text style={styles.texto}>Fecha: {fechaCorta(r.fechaEntregaEstimada ?? r.fechaEntregaVenta)}{r.fechaEntregaEstimada ? "" : " (tentativa)"}</Text>
        <Text style={styles.texto}>
          {r.formaEntrega === "retiro" ? `Retiro en: ${r.ubicacionEntrega}` : r.formaEntrega === "domicilio" ? `En el criadero: ${r.ubicacionEntrega}` : "Se elige al confirmar"}
        </Text>
        {r.latitud !== null ? <Text style={styles.sub}>GPS {r.latitud.toFixed(5)}, {r.longitud?.toFixed(5)}</Text> : null}
        <Text style={styles.texto}>Pago: {metodo ? `${metodo.titulo} (${metodo.detalle.toLowerCase()})` : "se elige al confirmar"}</Text>
      </Tarjeta>

      {editable ? (
        <Tarjeta>
          <Text style={styles.subtitulo}>¿Cambiar la cantidad?</Text>
          <CampoTexto etiqueta="Alevines" value={cantidad} onChangeText={(t) => setCantidad(t.replace(/\D/g, ""))} keyboardType="number-pad" />
          <Boton titulo="Guardar cantidad" variante="secundario" onPress={() => void guardarCantidad()} cargando={ocupado} />
          <Boton titulo="📅 Confirmar fecha, lugar y pago" variante="aviso" onPress={() => router.push({ pathname: "/reservas/confirmar/[id]", params: { id: r.id } })} />
        </Tarjeta>
      ) : null}

      {cancelable ? (
        <Tarjeta>
          <Text style={styles.subtitulo}>¿Ya no necesitas estos alevines?</Text>
          <Text style={styles.sub}>
            {r.estado === "pendiente" ? "Puedes cancelar sin costo." : "Puedes cancelar hasta que tus alevines salgan en camino."}
          </Text>
          <Boton titulo="Cancelar reserva" variante="peligro" onPress={() => void cancelar()} cargando={ocupado} />
        </Tarjeta>
      ) : null}

      {r.estado !== "cancelada" ? (
        <Comprobante reserva={r} alCambiar={setR} puedeAdjuntar={!esAdmin && (r.estado === "pendiente" || r.estado === "confirmada")} />
      ) : null}

      {esAdmin && r.estado !== "cancelada" ? (
        <Tarjeta>
          <Text style={styles.subtitulo}>Registrar pago recibido</Text>
          {r.saldo > 0 ? (
            <>
              <CampoTexto etiqueta={`Monto (saldo ${dinero(r.saldo)})`} value={monto} onChangeText={setMonto} keyboardType="decimal-pad" placeholder={r.saldo.toFixed(2)} />
              <View style={styles.fila}>
                <View style={styles.flex}><Boton titulo="Todo el saldo" variante="secundario" onPress={() => setMonto(r.saldo.toFixed(2))} /></View>
                <View style={styles.flex}><Boton titulo="💵 Registrar pago" variante="exito" onPress={() => void pagar()} cargando={ocupado} deshabilitado={!monto} motivo="Escribe el monto" /></View>
              </View>
            </>
          ) : (
            <Text style={styles.ok}>Pagado completo ✓</Text>
          )}
          <Text style={styles.subtitulo}>Estado de la entrega</Text>
          {r.estado === "pendiente" ? <Text style={styles.sub}>El criadero aún no confirma: no se puede despachar.</Text> : null}
          {r.estado === "confirmada" ? <Boton titulo="🚚 Marcar «En camino»" variante="primario" onPress={() => void estado("en_camino")} /> : null}
          {r.estado === "confirmada" || r.estado === "en_camino" ? <Boton titulo="✅ Marcar «Entregada»" variante="exito" onPress={() => void estado("entregada")} /> : null}
          {r.estado === "pendiente" || r.estado === "confirmada" ? <Text style={styles.sub}>Si el criadero ya no la quiere, él la cancela desde su app.</Text> : null}
        </Tarjeta>
      ) : null}

      {r.latitud !== null ? (
        <Boton titulo="📤 Compartir ubicación de entrega" variante="secundario" onPress={() => void servicioCompartir.compartir(mensajeDeReserva(r))} />
      ) : null}
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </Pantalla>
  );
}

const styles = StyleSheet.create({
  fila: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 8 },
  flex: { flex: 1 },
  titulo: { fontSize: 23, fontWeight: "900", color: colores.texto },
  subtitulo: { fontSize: 15, fontWeight: "900", color: colores.texto, marginTop: 4 },
  texto: { fontSize: 14, color: colores.texto },
  sub: { fontSize: 13, color: colores.textoSuave },
  ok: { fontSize: 14, fontWeight: "800", color: colores.exitoOscuro },
  error: { color: colores.error, fontSize: 14 },
});
