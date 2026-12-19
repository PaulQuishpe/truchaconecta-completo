/**
 * ADMINISTRADOR: publicar o editar una venta de alevines.
 *
 * PUBLICAR = 4 PASOS cortos, con valores sugeridos:
 *   1. Qué vendes  (importación → la cantidad se llena sola con lo disponible; mínimo 1.000)
 *   2. Precio      (muestra cuánto se cobraría si se vende todo)
 *   3. Entrega     (calendario; la fecha para confirmar se calcula sola; recuerda el último punto de retiro)
 *   4. Revisar y publicar
 * EDITAR = una sola pantalla (bajar cantidad por mortalidad, cambiar precio, terminar la venta).
 */
import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { obtenerImportaciones } from "@/modules/importaciones/composicion";
import { haptico } from "@/modules/perifericos/composicion";
import type { FotoElegida } from "@/modules/perifericos/domain/ports";
import { PanelFoto } from "@/modules/perifericos/presentation/components/PanelFoto";
import { ErrorApi } from "@/core/api/clienteApi";
import { Recuadro } from "@/shared/components/Aviso";
import { useAvisador } from "@/shared/components/Avisador";
import { Boton } from "@/shared/components/Boton";
import { CampoFecha } from "@/shared/components/CampoFecha";
import { CampoTexto } from "@/shared/components/CampoTexto";
import { Chips } from "@/shared/components/Chips";
import { Cargando, ErrorConReintento } from "@/shared/components/Estados";
import { Pantalla } from "@/shared/components/Pantalla";
import { Pasos } from "@/shared/components/Pasos";
import { Selector } from "@/shared/components/Selector";
import { Tarjeta } from "@/shared/components/Tarjeta";
import { mensajeDeError, resumenErrores } from "@/shared/errores";
import { dinero, fechaCorta, leerEntero, leerMonto, miles, precio } from "@/shared/formatos";
import { useCarga } from "@/shared/hooks/useCarga";
import { preferencias } from "@/shared/preferencias";
import { colores } from "@/shared/theme/colores";

import { actualizarVenta, obtenerVenta, publicarVenta, subirFotoVenta } from "../../composicion";
import { datosDeVenta, validarVenta, VENTA_VACIA, type DatosVenta, type ErroresVenta } from "../../domain/rules/validarVenta";

const TITULOS = ["Qué vendes", "Precio", "Entrega", "Revisar"];
const CAMPOS_DEL_PASO: (keyof DatosVenta)[][] = [["importacionId", "talla", "cantidadTotal", "cantidadMinima"], ["precioUnitario"], ["fechaEntrega"], []];
const TALLAS = ["2-3 cm", "3-5 cm", "5-7 cm", "7-10 cm"];
const CLAVE_PUNTO = "ultimo-punto-retiro";

const hoyISO = () => new Date().toISOString().slice(0, 10);
const restarDias = (iso: string, dias: number) => {
  const f = new Date(`${iso}T12:00:00`);
  f.setDate(f.getDate() - dias);
  return f.toISOString().slice(0, 10);
};

function Linea({ etiqueta, valor }: { etiqueta: string; valor: string }) {
  return (
    <View style={styles.linea}>
      <Text style={styles.lineaEtiqueta}>{etiqueta}</Text>
      <Text style={styles.lineaValor}>{valor}</Text>
    </View>
  );
}

export function FormularioVentaScreen({ id }: { id?: string }) {
  const router = useRouter();
  const { mostrar } = useAvisador();
  const editando = !!id;
  const { importacion } = useLocalSearchParams<{ importacion?: string }>();
  const [paso, setPaso] = useState(0);
  const [datos, setDatos] = useState<DatosVenta>({ ...VENTA_VACIA, importacionId: importacion ?? "" });
  const [errores, setErrores] = useState<ErroresVenta>({});
  const [general, setGeneral] = useState<string | null>(null);
  const [foto, setFoto] = useState<FotoElegida | null>(null);
  const [guardando, setGuardando] = useState(false);

  const carga = useCarga(async () => {
    const [importaciones, venta] = await Promise.all([
      editando ? Promise.resolve([]) : obtenerImportaciones.ejecutar(),
      id ? obtenerVenta.ejecutar(id) : Promise.resolve(null),
    ]);
    return { importaciones: importaciones.filter((i) => i.sinAsignar > 0), venta };
  }, [id]);
  const importaciones = carga.datos?.importaciones ?? [];

  useEffect(() => {
    if (carga.datos?.venta) setDatos(datosDeVenta(carga.datos.venta));
  }, [carga.datos?.venta]);

  // Valores sugeridos al publicar: el último punto de retiro y, si ya viene la importación, su cantidad.
  useEffect(() => {
    if (editando) return;
    void preferencias.leer(CLAVE_PUNTO).then((punto) => {
      if (punto) setDatos((d) => (d.puntoRetiro ? d : { ...d, puntoRetiro: punto }));
    });
  }, [editando]);
  useEffect(() => {
    if (editando || !datos.importacionId || datos.cantidadTotal) return;
    const elegida = importaciones.find((i) => i.id === datos.importacionId);
    if (elegida) setDatos((d) => ({ ...d, cantidadTotal: String(elegida.sinAsignar) }));
  }, [importaciones, datos.importacionId, datos.cantidadTotal, editando]);

  const cambiar = (campo: keyof DatosVenta, valor: string) => {
    setDatos((d) => ({ ...d, [campo]: valor }));
    setErrores((e) => ({ ...e, [campo]: undefined }));
    setGeneral(null);
  };

  function elegirImportacion(idImportacion: string) {
    const elegida = importaciones.find((i) => i.id === idImportacion);
    setDatos((d) => ({ ...d, importacionId: idImportacion, cantidadTotal: elegida ? String(elegida.sinAsignar) : d.cantidadTotal }));
    setErrores((e) => ({ ...e, importacionId: undefined, cantidadTotal: undefined }));
  }

  function siguiente() {
    const todos = validarVenta(datos, editando);
    const delPaso: ErroresVenta = {};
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

  async function guardar() {
    setGeneral(null);
    setGuardando(true);
    try {
      const resultado = id ? await actualizarVenta.ejecutar(id, datos) : await publicarVenta.ejecutar(datos);
      if (!resultado.ok) {
        setErrores(resultado.errores);
        setGeneral(resumenErrores(resultado.errores));
        if (!editando) setPaso(Math.max(0, CAMPOS_DEL_PASO.findIndex((c) => c.some((campo) => resultado.errores[campo]))));
        void haptico.error();
        return;
      }
      if (foto?.base64) await subirFotoVenta.ejecutar(resultado.venta.id, { ...foto });
      if (datos.puntoRetiro.trim()) void preferencias.guardar(CLAVE_PUNTO, datos.puntoRetiro.trim());
      void haptico.exito();
      mostrar(editando ? "Cambios guardados ✅" : `Venta ${resultado.venta.codigo} publicada ✅`, {
        detalle: editando ? undefined : "Ya avisamos a los criaderos para que reserven.",
      });
      router.replace({ pathname: "/ventas/[id]", params: { id: resultado.venta.id } });
    } catch (e) {
      // Errores del servidor junto a su casilla (por ejemplo, "Solo quedan 15.000 disponibles").
      if (e instanceof ErrorApi && Object.keys(e.campos).length) {
        setErrores(e.campos as ErroresVenta);
        if (!editando) setPaso(Math.max(0, CAMPOS_DEL_PASO.findIndex((c) => c.some((campo) => (e.campos as ErroresVenta)[campo]))));
      }
      setGeneral(mensajeDeError(e));
      void haptico.error();
    } finally {
      setGuardando(false);
    }
  }

  if (carga.cargando) return <Cargando />;
  if (carga.error) return <Pantalla><ErrorConReintento mensaje={carga.error} alReintentar={() => void carga.recargar()} /></Pantalla>;
  const elegida = importaciones.find((i) => i.id === datos.importacionId);
  const venta = carga.datos?.venta;
  const total = leerEntero(datos.cantidadTotal);
  const valorPrecio = leerMonto(datos.precioUnitario);
  const fechaValida = /^\d{4}-\d{2}-\d{2}$/.test(datos.fechaEntrega);

  // ---------- Campos reutilizados en los dos modos ----------
  const campoTalla = (
    <View style={styles.bloque}>
      <CampoTexto etiqueta="Talla o edad" value={datos.talla} onChangeText={(t) => cambiar("talla", t)} error={errores.talla} placeholder="3-5 cm" autoCapitalize="none" />
      <View style={styles.rapidas}>
        {TALLAS.map((t) => (
          <Pressable key={t} onPress={() => cambiar("talla", t)} style={[styles.rapida, datos.talla === t && styles.rapidaActiva]} accessibilityRole="button" accessibilityState={{ selected: datos.talla === t }}>
            <Text style={[styles.rapidaTexto, datos.talla === t && styles.rapidaTextoActivo]}>{t}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
  const campoCantidades = (
    <View style={styles.dos}>
      <View style={styles.flex}><CampoTexto etiqueta="Alevines a la venta" value={datos.cantidadTotal} onChangeText={(t) => cambiar("cantidadTotal", t)} error={errores.cantidadTotal} keyboardType="number-pad" placeholder={elegida ? String(elegida.sinAsignar) : "50000"} /></View>
      <View style={styles.flex}><CampoTexto etiqueta="Mínimo por reserva" value={datos.cantidadMinima} onChangeText={(t) => cambiar("cantidadMinima", t)} error={errores.cantidadMinima} keyboardType="number-pad" /></View>
    </View>
  );
  const campoPrecio = (
    <CampoTexto etiqueta="Precio por alevín ($)" value={datos.precioUnitario} onChangeText={(t) => cambiar("precioUnitario", t)} error={errores.precioUnitario} keyboardType="decimal-pad" placeholder="0,15" />
  );
  const campoFecha = (
    <CampoFecha
      etiqueta="Fecha tentativa de entrega"
      valor={datos.fechaEntrega}
      onChange={(f) => cambiar("fechaEntrega", f)}
      error={errores.fechaEntrega}
      minimo={editando ? undefined : hoyISO()}
      ayuda={fechaValida ? `La app pedirá a los criaderos confirmar desde el ${fechaCorta(restarDias(datos.fechaEntrega, 15))} (15 días antes).` : undefined}
    />
  );
  const campoPunto = <CampoTexto etiqueta="Punto de retiro (para quien prefiera recoger)" value={datos.puntoRetiro} onChangeText={(t) => cambiar("puntoRetiro", t)} placeholder="Bodega, Papallacta km 3" autoCapitalize="sentences" />;

  // ---------- EDITAR: una sola pantalla ----------
  if (editando) {
    return (
      <Pantalla pie={<><Boton titulo="Guardar cambios" variante="exito" onPress={() => void guardar()} cargando={guardando} />{general ? <Text style={styles.error}>{general}</Text> : null}</>}>
        {venta ? (
          <Recuadro icono="🐟">
            {venta.codigo} · {miles(venta.reservado)} alevines reservados. Si hubo mortalidad, baja la cantidad: la app muestra a quién alcanza según la prioridad.
          </Recuadro>
        ) : null}
        <PanelFoto etiqueta="Foto de los alevines (opcional)" uri={foto?.uri ?? venta?.foto ?? null} alElegir={setFoto} />
        {campoTalla}
        {campoCantidades}
        {campoPrecio}
        {campoFecha}
        {campoPunto}
        <Chips etiqueta="Estado" opciones={[{ valor: "abierta", texto: "Abierta" }, { valor: "cerrada", texto: "Terminada" }]} valor={datos.estado} onChange={(v) => setDatos((d) => ({ ...d, estado: v }))} />
        {datos.estado === "cerrada" ? (
          <Recuadro icono="ℹ️">Terminada: ya no recibe reservas. Los alevines que nadie reservó vuelven a la importación y puedes usarlos en otra venta.</Recuadro>
        ) : null}
      </Pantalla>
    );
  }

  // ---------- PUBLICAR: 4 pasos ----------
  const ultimo = paso === TITULOS.length - 1;
  return (
    <Pantalla
      pie={
        <>
          <View style={styles.dos}>
            {paso > 0 ? <View style={styles.flex}><Boton titulo="‹ Atrás" variante="secundario" onPress={() => { setPaso((p) => p - 1); setGeneral(null); }} /></View> : null}
            <View style={styles.flex}>
              {ultimo ? (
                <Boton titulo="✓ Publicar y avisar" variante="exito" onPress={() => void guardar()} cargando={guardando} />
              ) : (
                <Boton titulo="Siguiente ›" variante="primario" onPress={siguiente} deshabilitado={paso === 0 && importaciones.length === 0} motivo="Primero necesitas una importación con alevines disponibles." />
              )}
            </View>
          </View>
          {general ? <Text style={styles.error}>{general}</Text> : null}
        </>
      }
    >
      <Pasos actual={paso} titulos={TITULOS} />

      {paso === 0 ? (
        <>
          <Text style={styles.pregunta}>¿Qué alevines vas a vender?</Text>
          <Text style={styles.etiqueta}>Salen de la importación</Text>
          {importaciones.length === 0 ? (
            <>
              <Recuadro icono="⚠️" tono="atencion">No hay importaciones con alevines disponibles para vender. Registra una importación, o termina una venta: lo que nadie reservó vuelve a su importación.</Recuadro>
              <Boton titulo="📦 Registrar una importación" variante="primario" onPress={() => router.replace("/importaciones/nueva")} />
            </>
          ) : (
            <Selector
              columnas={1}
              opciones={importaciones.map((i) => ({ valor: i.id, texto: `${i.codigo} · ${i.pais} · ${i.proveedor}`, detalle: `${miles(i.sinAsignar)} alevines disponibles para vender` }))}
              valor={datos.importacionId}
              onChange={elegirImportacion}
              error={errores.importacionId}
            />
          )}
          {campoTalla}
          {campoCantidades}
          {elegida ? <Text style={styles.sub}>Puedes vender hasta {miles(elegida.sinAsignar)}. Si vendes menos, el resto queda para otra venta.</Text> : null}
        </>
      ) : null}

      {paso === 1 ? (
        <>
          <Text style={styles.pregunta}>¿A cuánto vendes cada alevín?</Text>
          {campoPrecio}
          {valorPrecio > 0 && total > 0 ? (
            <Tarjeta estilo={styles.totalCaja}>
              <Text style={styles.sub}>Si vendes los {miles(total)}</Text>
              <Text style={styles.total}>{dinero(total * valorPrecio)}</Text>
            </Tarjeta>
          ) : null}
        </>
      ) : null}

      {paso === 2 ? (
        <>
          <Text style={styles.pregunta}>¿Cuándo y dónde se entregan?</Text>
          {campoFecha}
          {campoPunto}
          <PanelFoto etiqueta="Foto de los alevines (opcional)" uri={foto?.uri ?? null} alElegir={setFoto} />
        </>
      ) : null}

      {paso === 3 ? (
        <>
          <Text style={styles.pregunta}>Revisa y publica</Text>
          <Tarjeta>
            <Linea etiqueta="Importación" valor={elegida ? `${elegida.codigo} · ${elegida.pais}` : "—"} />
            <Linea etiqueta="Alevines" valor={`${miles(total)} · ${datos.talla}`} />
            <Linea etiqueta="Mínimo por reserva" valor={miles(leerEntero(datos.cantidadMinima))} />
            <Linea etiqueta="Precio" valor={`${precio(valorPrecio)} c/u`} />
            <Linea etiqueta="Entrega" valor={fechaCorta(datos.fechaEntrega)} />
            <Linea etiqueta="Confirmar desde" valor={fechaValida ? fechaCorta(restarDias(datos.fechaEntrega, 15)) : "—"} />
            <Linea etiqueta="Punto de retiro" valor={datos.puntoRetiro || "—"} />
          </Tarjeta>
          <CampoTexto etiqueta="Código (opcional: se genera solo)" value={datos.codigo} onChangeText={(t) => cambiar("codigo", t)} error={errores.codigo} autoCapitalize="characters" placeholder="ALV-2027-004" />
          <Recuadro icono="🔔">Al publicar, a todos los criaderos les llega un aviso para que reserven.</Recuadro>
        </>
      ) : null}
    </Pantalla>
  );
}

const styles = StyleSheet.create({
  pregunta: { fontSize: 19, fontWeight: "900", color: colores.texto },
  etiqueta: { fontSize: 14, fontWeight: "800", color: colores.texto },
  sub: { fontSize: 13, color: colores.textoSuave },
  bloque: { gap: 8 },
  dos: { flexDirection: "row", gap: 10 },
  flex: { flex: 1 },
  error: { color: colores.error, fontSize: 14, textAlign: "center" },
  rapidas: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  rapida: { paddingVertical: 8, paddingHorizontal: 12, borderRadius: 20, backgroundColor: colores.botonCelesteFondo, borderWidth: 1.5, borderColor: colores.botonCelesteBorde },
  rapidaActiva: { backgroundColor: colores.botonAzul, borderColor: colores.botonAzul },
  rapidaTexto: { fontSize: 14, fontWeight: "800", color: colores.botonCelesteTexto },
  rapidaTextoActivo: { color: "#FFFFFF" },
  totalCaja: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  total: { fontSize: 24, fontWeight: "900", color: colores.exitoOscuro },
  linea: { flexDirection: "row", justifyContent: "space-between", gap: 12, paddingVertical: 4 },
  lineaEtiqueta: { fontSize: 14, color: colores.textoSuave },
  lineaValor: { flex: 1, textAlign: "right", fontSize: 14, fontWeight: "800", color: colores.texto },
});
