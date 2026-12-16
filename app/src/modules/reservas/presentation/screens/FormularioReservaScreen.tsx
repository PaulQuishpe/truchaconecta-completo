import { ActivityIndicator, Alert, Image, Linking, ScrollView, StyleSheet, Switch, Text, View } from "react-native";

import { enlaceMapa } from "@/modules/perifericos/domain/logica/formatoCompartir";

import { Boton } from "@/shared/components/Boton";
import { CampoTexto } from "@/shared/components/CampoTexto";
import { Chips } from "@/shared/components/Chips";
import { Encabezado } from "@/shared/components/Encabezado";
import { formatearFecha } from "@/shared/formatos";
import { colores } from "@/shared/theme/colores";
import { imagenes } from "@/shared/theme/imagenes";

import { ESTADOS_RESERVA, METODOS_PAGO } from "../../domain/entities/Reserva";
import { ETIQUETA_ESTADO, ETIQUETA_PAGO } from "../etiquetas";
import { useFormularioReserva } from "../hooks/useFormularioReserva";

type Props = { loteId?: string; id?: string };

export function FormularioReservaScreen({ loteId, id }: Props) {
  const f = useFormularioReserva({ loteId, id });

  if (f.cargando) {
    return (
      <View style={styles.centro}>
        <ActivityIndicator size="large" color={colores.primario} />
      </View>
    );
  }

  if (!f.lote) {
    return (
      <View style={styles.centro}>
        <Text style={styles.error}>{f.errorGeneral ?? "No se encontró el lote."}</Text>
      </View>
    );
  }

  const { datos, errores, editable, esAdmin } = f;
  const esNueva = id === undefined;
  const pideComprobante = datos.metodoPago !== "efectivo";
  const imagen = f.comprobante?.uri ?? f.urlComprobante;

  function confirmarEliminar() {
    Alert.alert("Eliminar reserva", "¿Seguro que deseas eliminarla? No se puede deshacer.", [
      { text: "Cancelar", style: "cancel" },
      { text: "Eliminar", style: "destructive", onPress: () => void f.eliminar() },
    ]);
  }

  function confirmarCancelar() {
    Alert.alert("Cancelar reserva", "Las ovas volverán a estar disponibles.", [
      { text: "No", style: "cancel" },
      { text: "Sí, cancelar", style: "destructive", onPress: () => void f.guardar("cancelada") },
    ]);
  }

  return (
    <ScrollView style={styles.pantalla} contentContainerStyle={styles.contenido} keyboardShouldPersistTaps="handled">
      <Encabezado imagen={imagenes.ovas} titulo={esNueva ? "Reserva tus ovas" : "Detalle de la reserva"} subtitulo="Ovas embrionadas de trucha arcoíris, listas para tu criadero." alto={64} />
      <View style={styles.ficha}>
        <Text style={styles.codigo}>{f.lote.codigo}</Text>
        <Text style={styles.texto}>{f.lote.producto}</Text>
        <Text style={styles.detalle}>
          Importación: {f.lote.fechaImportacion} · Llegada estimada: {f.lote.fechaLlegadaEstimada}
        </Text>
        <Text style={styles.detalle}>
          Disponible: {f.disponible.toLocaleString("es")} · ${f.lote.precioUnitario.toFixed(3)} por unidad
        </Text>
        {f.reserva && esAdmin ? (
          <Text style={styles.texto}>
            Negociante: {f.reserva.usuarioNombre}
            {f.reserva.negocio ? ` (${f.reserva.negocio})` : ""}
          </Text>
        ) : null}
        {f.reserva ? <Text style={styles.estado}>Estado: {ETIQUETA_ESTADO[f.reserva.estado]}</Text> : null}
      </View>

      {!editable ? (
        <Text style={styles.aviso}>Esta reserva ya fue procesada y solo el administrador puede modificarla.</Text>
      ) : null}

      <CampoTexto etiqueta="Cantidad de ovas" value={datos.cantidad} onChangeText={(t) => f.cambiar("cantidad", t)} error={errores.cantidad} keyboardType="number-pad" placeholder="5000" editable={editable} />
      <Text style={styles.total}>Total estimado: ${f.totalEstimado.toFixed(2)}</Text>

      <Chips
        etiqueta="Método de pago"
        valor={datos.metodoPago}
        onChange={(v) => f.cambiar("metodoPago", v)}
        opciones={METODOS_PAGO.map((m) => ({ valor: m, texto: ETIQUETA_PAGO[m] }))}
        deshabilitado={!editable}
        error={errores.metodoPago}
      />

      {pideComprobante ? (
        <View style={styles.bloque}>
          <Text style={styles.etiqueta}>Comprobante de la transacción</Text>
          {imagen ? <Image source={{ uri: imagen }} style={styles.comprobante} resizeMode="contain" /> : <Text style={styles.detalle}>Aún no has adjuntado el comprobante.</Text>}
          {editable ? (
            <View style={styles.fila}>
              <View style={styles.mitad}><Boton titulo="Elegir de galería" variante="borde" onPress={() => void f.elegirImagen("galeria")} /></View>
              <View style={styles.mitad}><Boton titulo="Tomar foto" variante="borde" onPress={() => void f.elegirImagen("camara")} /></View>
            </View>
          ) : null}
          {errores.comprobante ? <Text style={styles.error}>{errores.comprobante}</Text> : null}
        </View>
      ) : null}

      <View style={styles.bloque}>
        <View style={styles.filaEntre}>
          <Text style={styles.etiqueta}>¿Requiere factura?</Text>
          <Switch value={datos.requiereFactura} onValueChange={(v) => f.cambiar("requiereFactura", v)} disabled={!editable} trackColor={{ true: colores.primario }} />
        </View>
        {datos.requiereFactura ? (
          <>
            <CampoTexto etiqueta="Nombre o razón social" value={datos.facturaNombre} onChangeText={(t) => f.cambiar("facturaNombre", t)} error={errores.facturaNombre} autoCapitalize="words" editable={editable} />
            <CampoTexto etiqueta="Cédula o RUC" value={datos.facturaIdentificacion} onChangeText={(t) => f.cambiar("facturaIdentificacion", t)} error={errores.facturaIdentificacion} keyboardType="number-pad" editable={editable} />
            <CampoTexto etiqueta="Correo para la factura" value={datos.facturaEmail} onChangeText={(t) => f.cambiar("facturaEmail", t)} error={errores.facturaEmail} keyboardType="email-address" editable={editable} />
          </>
        ) : null}
      </View>

      <CampoTexto etiqueta="Ubicación de entrega" value={datos.ubicacionEntrega} onChangeText={(t) => f.cambiar("ubicacionEntrega", t)} error={errores.ubicacionEntrega} multiline autoCapitalize="sentences" placeholder="Ciudad, calle y referencia del criadero" editable={editable} />

      {/* Semana 7: punto GPS de entrega */}
      <View style={styles.bloque}>
        <Text style={styles.etiqueta}>Punto GPS de entrega (opcional)</Text>
        {editable ? <Boton titulo={f.gps.buscando ? "Buscando señal GPS..." : "Usar mi ubicación"} variante="borde" onPress={() => void f.usarMiUbicacion()} cargando={f.gps.buscando} /> : null}
        {f.gps.error ? <Text style={styles.error}>{f.gps.error}</Text> : null}
        {f.gps.irAjustes ? <Boton titulo="Abrir Ajustes" variante="borde" onPress={() => void Linking.openSettings()} /> : null}
        <View style={styles.fila}>
          <View style={styles.mitad}>
            <CampoTexto etiqueta="Latitud" value={datos.latitud ?? ""} onChangeText={(t) => f.cambiar("latitud", t)} error={errores.latitud} keyboardType="numbers-and-punctuation" placeholder="-0.2202" editable={editable} />
          </View>
          <View style={styles.mitad}>
            <CampoTexto etiqueta="Longitud" value={datos.longitud ?? ""} onChangeText={(t) => f.cambiar("longitud", t)} error={errores.longitud} keyboardType="numbers-and-punctuation" placeholder="-78.5122" editable={editable} />
          </View>
        </View>
        {datos.latitud && datos.longitud && !errores.latitud && !errores.longitud ? (
          <Text style={styles.link} onPress={() => void Linking.openURL(enlaceMapa(Number(datos.latitud), Number(datos.longitud)))}>
            Ver en el mapa
          </Text>
        ) : null}
      </View>

      {esAdmin && !esNueva ? (
        <View style={styles.bloque}>
          <Text style={styles.subtitulo}>Gestión del administrador</Text>
          <Chips etiqueta="Estado" valor={datos.estado} onChange={(v) => f.cambiar("estado", v)} opciones={ESTADOS_RESERVA.map((e) => ({ valor: e, texto: ETIQUETA_ESTADO[e] }))} error={errores.estado} />
          <CampoTexto etiqueta="Fecha de entrega estimada (AAAA-MM-DD)" value={datos.fechaEntregaEstimada} onChangeText={(t) => f.cambiar("fechaEntregaEstimada", formatearFecha(t))} error={errores.fechaEntregaEstimada} placeholder="2026-12-20" keyboardType="number-pad" />
        </View>
      ) : null}

      {!esAdmin && f.reserva?.fechaEntregaEstimada ? (
        <Text style={styles.texto}>Entrega estimada: {f.reserva.fechaEntregaEstimada}</Text>
      ) : null}

      {f.errorGeneral ? <Text style={styles.error}>{f.errorGeneral}</Text> : null}

      {editable ? <Boton titulo={esNueva ? "Reservar" : "Guardar cambios"} onPress={() => void f.guardar()} cargando={f.guardando} /> : null}
      {!esNueva ? <Boton titulo="Compartir reserva" variante="borde" onPress={f.compartir} /> : null}
      {!esNueva && !esAdmin && editable ? <Boton titulo="Cancelar reserva" variante="borde" onPress={confirmarCancelar} /> : null}
      {!esNueva && (esAdmin || editable) ? <Boton titulo="Eliminar reserva" variante="peligro" onPress={confirmarEliminar} /> : null}

      <Text style={styles.nota}>
        La reserva digital no reemplaza los permisos sanitarios ni los trámites de importación vigentes en Ecuador.
      </Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  pantalla: { flex: 1, backgroundColor: colores.fondo },
  contenido: { padding: 16, gap: 14 },
  centro: { flex: 1, alignItems: "center", justifyContent: "center", padding: 24 },
  ficha: { backgroundColor: colores.superficie, borderWidth: 1, borderColor: colores.borde, borderRadius: 12, padding: 14, gap: 3 },
  codigo: { fontSize: 22, fontWeight: "800", color: colores.primario },
  texto: { fontSize: 15, color: colores.texto },
  detalle: { fontSize: 13, color: colores.textoSuave },
  estado: { fontSize: 14, fontWeight: "700", color: colores.acento, marginTop: 4 },
  aviso: { fontSize: 13, color: colores.acento },
  total: { fontSize: 16, fontWeight: "700", color: colores.texto },
  bloque: { gap: 10, backgroundColor: colores.superficie, borderWidth: 1, borderColor: colores.borde, borderRadius: 12, padding: 14 },
  etiqueta: { fontSize: 14, fontWeight: "600", color: colores.texto },
  subtitulo: { fontSize: 15, fontWeight: "700", color: colores.primario },
  comprobante: { width: "100%", height: 200, borderRadius: 8, backgroundColor: "#EEF2F4" },
  fila: { flexDirection: "row", gap: 10 },
  filaEntre: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  mitad: { flex: 1 },
  error: { color: colores.error, fontSize: 14 },
  nota: { fontSize: 12, color: colores.textoSuave },
  link: { color: colores.primario, fontSize: 14, fontWeight: "600" },
});
