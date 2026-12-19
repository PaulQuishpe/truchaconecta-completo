/**
 * CRIADERO: confirmar la reserva (la app lo pide 15 días antes de la entrega), en 3 PASOS:
 *   1. ¿Dónde y cuándo la recibes? (en mi criadero con GPS / retiro en punto)
 *   2. ¿Cómo pagas? (con transferencia o anticipo se adjunta el comprobante)
 *   3. Revisar y confirmar
 */
import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { Linking, StyleSheet, Text, View } from "react-native";

import { haptico } from "@/modules/perifericos/composicion";
import { useUbicacion } from "@/modules/perifericos/presentation/hooks/useUbicacion";
import { ErrorApi } from "@/core/api/clienteApi";
import { Recuadro } from "@/shared/components/Aviso";
import { useAvisador } from "@/shared/components/Avisador";
import { Boton } from "@/shared/components/Boton";
import { CampoFecha } from "@/shared/components/CampoFecha";
import { Pasos } from "@/shared/components/Pasos";
import { Tarjeta } from "@/shared/components/Tarjeta";
import { CampoTexto } from "@/shared/components/CampoTexto";
import { Cargando, ErrorConReintento, Vacio } from "@/shared/components/Estados";
import { Pantalla } from "@/shared/components/Pantalla";
import { Selector } from "@/shared/components/Selector";
import { mensajeDeError } from "@/shared/errores";
import { dinero, diasHasta, fechaCorta, miles } from "@/shared/formatos";
import { useCarga } from "@/shared/hooks/useCarga";
import { colores } from "@/shared/theme/colores";

import { confirmarReserva, obtenerReserva } from "../../composicion";
import type { DatosConfirmacion, FormaEntrega, MetodoPago, Reserva } from "../../domain/entities/Reserva";
import { PAGOS, pideComprobante, validarConfirmacion, type ErroresConfirmacion } from "../../domain/rules/reglasReserva";
import { Comprobante } from "../components/Comprobante";

const TITULOS = ["Entrega", "Pago", "Revisar"];
const CAMPOS_DEL_PASO: (keyof ErroresConfirmacion)[][] = [["fechaEntrega", "formaEntrega", "ubicacionEntrega"], ["metodoPago", "comprobante"], []];
const hoyISO = () => new Date().toISOString().slice(0, 10);

function Linea({ etiqueta, valor }: { etiqueta: string; valor: string }) {
  return (
    <View style={styles.linea}>
      <Text style={styles.lineaEtiqueta}>{etiqueta}</Text>
      <Text style={styles.lineaValor}>{valor}</Text>
    </View>
  );
}

export function ConfirmarReservaScreen({ id }: { id: string }) {
  const router = useRouter();
  const { mostrar } = useAvisador();
  const carga = useCarga(() => obtenerReserva.ejecutar(id), [id]);
  const gps = useUbicacion();
  const [paso, setPaso] = useState(0);
  const [reserva, setReserva] = useState<Reserva | null>(null);
  const [datos, setDatos] = useState<DatosConfirmacion>({ fechaEntrega: "", formaEntrega: "", metodoPago: "", ubicacionEntrega: "", latitud: null, longitud: null });
  const [errores, setErrores] = useState<ErroresConfirmacion>({});
  const [general, setGeneral] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);

  useEffect(() => {
    if (carga.datos) {
      setReserva(carga.datos);
      setDatos((d) => ({ ...d, fechaEntrega: d.fechaEntrega || carga.datos!.fechaEntregaVenta }));
    }
  }, [carga.datos]);

  const cambiar = <K extends keyof DatosConfirmacion>(campo: K, valor: DatosConfirmacion[K]) => {
    setDatos((d) => ({ ...d, [campo]: valor }));
    setErrores((e) => ({ ...e, [campo]: undefined }));
    setGeneral(null);
  };

  async function usarGps() {
    const punto = await gps.obtener();
    if (punto) setDatos((d) => ({ ...d, latitud: punto.latitud, longitud: punto.longitud, ubicacionEntrega: d.ubicacionEntrega || "Ubicación GPS de mi criadero" }));
  }

  /** Valida SOLO los campos del paso actual antes de avanzar. */
  function siguiente() {
    if (!reserva) return;
    const todos = validarConfirmacion(datos, !!reserva.comprobantePath);
    const delPaso: ErroresConfirmacion = {};
    for (const campo of CAMPOS_DEL_PASO[paso]) if (todos[campo]) delPaso[campo] = todos[campo];
    if (Object.keys(delPaso).length) {
      setErrores(delPaso);
      setGeneral("Completa lo marcado en rojo para seguir.");
      void haptico.error();
      return;
    }
    setErrores({});
    setGeneral(null);
    setPaso((p) => p + 1);
  }

  async function confirmar() {
    if (!reserva) return;
    setGeneral(null);
    setGuardando(true);
    try {
      const r = await confirmarReserva.ejecutar(reserva, datos);
      if (!r.ok) {
        setErrores(r.errores);
        setGeneral("Revisa los datos marcados en rojo.");
        setPaso(Math.max(0, CAMPOS_DEL_PASO.findIndex((campos) => campos.some((c) => r.errores[c]))));
        void haptico.error();
        return;
      }
      void haptico.exito();
      mostrar("Reserva confirmada ✅", { detalle: `Eres el #${r.reserva.prioridad ?? "—"} en la entrega de ${r.reserva.loteCodigo}.` });
      router.replace({ pathname: "/reservas/[id]", params: { id: r.reserva.id } });
    } catch (e) {
      if (e instanceof ErrorApi && Object.keys(e.campos).length) setErrores(e.campos as ErroresConfirmacion);
      setGeneral(mensajeDeError(e));
      void haptico.error();
    } finally {
      setGuardando(false);
    }
  }

  if (carga.cargando) return <Cargando />;
  if (carga.error) return <Pantalla><ErrorConReintento mensaje={carga.error} alReintentar={() => void carga.recargar()} /></Pantalla>;
  if (!reserva) return <Pantalla><Vacio texto="La reserva no existe." /></Pantalla>;
  if (reserva.estado !== "pendiente") {
    return <Pantalla><Recuadro icono="✅">Esta reserva ya está {reserva.estado === "cancelada" ? "cancelada" : "confirmada"}.</Recuadro><Boton titulo="Ver la reserva" onPress={() => router.replace({ pathname: "/reservas/[id]", params: { id } })} /></Pantalla>;
  }
  const dias = diasHasta(reserva.fechaEntregaVenta);
  const metodo = PAGOS.find((p) => p.valor === datos.metodoPago);
  const ultimo = paso === TITULOS.length - 1;

  return (
    <Pantalla
      pie={
        <>
          <View style={styles.botones}>
            {paso > 0 ? <View style={styles.flex}><Boton titulo="‹ Atrás" variante="secundario" onPress={() => { setPaso((p) => p - 1); setGeneral(null); }} /></View> : null}
            <View style={styles.flex}>
              {ultimo ? (
                <Boton titulo="✓ Confirmar reserva" variante="exito" onPress={() => void confirmar()} cargando={guardando} />
              ) : (
                <Boton titulo="Siguiente ›" variante="primario" onPress={siguiente} />
              )}
            </View>
          </View>
          {general ? <Text style={styles.error}>{general}</Text> : null}
        </>
      }
    >
      <Pasos actual={paso} titulos={TITULOS} />
      <Recuadro icono="⏰" tono="atencion">
        {reserva.loteCodigo} · {miles(reserva.cantidad)} alevines · {dinero(reserva.total)}. {dias >= 0 ? `Faltan ${dias} días para la entrega tentativa (${fechaCorta(reserva.fechaEntregaVenta)}).` : ""}
      </Recuadro>

      {paso === 0 ? (
        <>
          <Text style={styles.pregunta}>¿Dónde y cuándo recibes los alevines?</Text>
          <Selector<FormaEntrega>
            opciones={[{ valor: "domicilio", texto: "🚚 En mi criadero", detalle: "Te los llevamos" }, { valor: "retiro", texto: "🏪 Los retiro yo", detalle: reserva.puntoRetiro || "En el punto del importador" }]}
            valor={datos.formaEntrega}
            onChange={(v) => cambiar("formaEntrega", v)}
            error={errores.formaEntrega}
          />
          {datos.formaEntrega === "domicilio" ? (
            <View style={styles.bloque}>
              <CampoTexto etiqueta="Dirección de tu criadero" value={datos.ubicacionEntrega} onChangeText={(t) => cambiar("ubicacionEntrega", t)} error={errores.ubicacionEntrega} autoCapitalize="sentences" placeholder="Vía Papallacta km 12" />
              <Boton titulo={gps.buscando ? "Buscando ubicación…" : "📍 Usar mi ubicación (GPS)"} variante="secundario" onPress={() => void usarGps()} cargando={gps.buscando} />
              {datos.latitud !== null ? <Text style={styles.ok}>GPS {datos.latitud.toFixed(5)}, {datos.longitud?.toFixed(5)} ✓</Text> : null}
              {gps.error ? <Text style={styles.error}>{gps.error}</Text> : null}
              {gps.irAjustes ? <Boton titulo="Abrir Ajustes" variante="secundario" onPress={() => void Linking.openSettings()} /> : null}
            </View>
          ) : datos.formaEntrega === "retiro" ? (
            <Recuadro icono="🏪">Retiras en: {reserva.puntoRetiro || "el punto que indique el importador"}.</Recuadro>
          ) : null}
          <CampoFecha etiqueta="Fecha de entrega" valor={datos.fechaEntrega} onChange={(f) => cambiar("fechaEntrega", f)} error={errores.fechaEntrega} minimo={hoyISO()} ayuda="Ya viene con la fecha tentativa; cámbiala solo si necesitas otra." />
        </>
      ) : null}

      {paso === 1 ? (
        <>
          <Text style={styles.pregunta}>¿Cómo vas a pagar {dinero(reserva.total)}?</Text>
          <Selector<MetodoPago>
            opciones={PAGOS.map((p) => ({ valor: p.valor, texto: p.titulo, detalle: p.detalle }))}
            valor={datos.metodoPago}
            onChange={(v) => cambiar("metodoPago", v)}
            error={errores.metodoPago}
          />
          {pideComprobante(datos.metodoPago) ? (
            <Comprobante reserva={reserva} alCambiar={(r) => { setReserva(r); setErrores((e) => ({ ...e, comprobante: undefined })); }} puedeAdjuntar error={errores.comprobante} />
          ) : null}
        </>
      ) : null}

      {paso === 2 ? (
        <>
          <Text style={styles.pregunta}>Revisa y confirma</Text>
          <Tarjeta>
            <Linea etiqueta="Alevines" valor={`${miles(reserva.cantidad)} · ${reserva.talla}`} />
            <Linea etiqueta="Total" valor={dinero(reserva.total)} />
            <Linea etiqueta="Entrega" valor={datos.formaEntrega === "retiro" ? `Retiro en ${reserva.puntoRetiro || "el punto"}` : `En mi criadero · ${datos.ubicacionEntrega}`} />
            <Linea etiqueta="Fecha" valor={fechaCorta(datos.fechaEntrega)} />
            <Linea etiqueta="Pago" valor={metodo ? `${metodo.titulo} (${metodo.detalle.toLowerCase()})` : "—"} />
          </Tarjeta>
          <Recuadro icono="🥇">Al confirmar ganas prioridad: quien confirma primero recibe primero. Después ya no puedes cambiar la cantidad.</Recuadro>
        </>
      ) : null}
    </Pantalla>
  );
}

const styles = StyleSheet.create({
  pregunta: { fontSize: 19, fontWeight: "900", color: colores.texto },
  bloque: { gap: 8 },
  botones: { flexDirection: "row", gap: 10 },
  flex: { flex: 1 },
  ok: { fontSize: 13, fontWeight: "800", color: colores.exitoOscuro },
  error: { color: colores.error, fontSize: 14, textAlign: "center" },
  linea: { flexDirection: "row", justifyContent: "space-between", gap: 12, paddingVertical: 4 },
  lineaEtiqueta: { fontSize: 14, color: colores.textoSuave },
  lineaValor: { flex: 1, textAlign: "right", fontSize: 14, fontWeight: "800", color: colores.texto },
});
