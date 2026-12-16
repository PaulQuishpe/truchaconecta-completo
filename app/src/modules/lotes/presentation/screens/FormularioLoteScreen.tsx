import { ActivityIndicator, Alert, ScrollView, StyleSheet, Text, View } from "react-native";

import { useAuth } from "@/modules/auth/presentation/AuthContext";
import { servicioCompartir } from "@/modules/perifericos/composicion";
import { enlaceDeLote } from "@/modules/perifericos/domain/logica/interpretarCodigo";
import { mensajeDeLote } from "@/modules/perifericos/domain/logica/formatoCompartir";
import { PanelFoto } from "@/modules/perifericos/presentation/components/PanelFoto";
import { Boton } from "@/shared/components/Boton";
import { Encabezado } from "@/shared/components/Encabezado";
import { CampoTexto } from "@/shared/components/CampoTexto";
import { Chips } from "@/shared/components/Chips";
import { formatearFecha } from "@/shared/formatos";
import { colores } from "@/shared/theme/colores";
import { imagenes } from "@/shared/theme/imagenes";

import { ESTADOS_LOTE } from "../../domain/entities/Lote";
import { useFormularioLote } from "../hooks/useFormularioLote";

export function FormularioLoteScreen({ id }: { id?: string }) {
  const { esAdmin } = useAuth();
  const { datos, errores, errorGeneral, cargando, guardando, cambiar, guardar, eliminar, fotoPendiente, setFotoPendiente, fotoActual } =
    useFormularioLote(id);

  if (!esAdmin) {
    return (
      <View style={styles.centro}>
        <Text style={styles.texto}>Solo el administrador puede gestionar lotes.</Text>
      </View>
    );
  }

  if (cargando) {
    return (
      <View style={styles.centro}>
        <ActivityIndicator size="large" color={colores.primario} />
      </View>
    );
  }

  function confirmarEliminar() {
    Alert.alert("Eliminar lote", "¿Seguro que deseas eliminarlo? No se puede deshacer.", [
      { text: "Cancelar", style: "cancel" },
      { text: "Eliminar", style: "destructive", onPress: () => void eliminar() },
    ]);
  }

  return (
    <ScrollView style={styles.pantalla} contentContainerStyle={styles.contenido} keyboardShouldPersistTaps="handled">
      <Encabezado imagen={imagenes.trucha} titulo={id === undefined ? "Nuevo lote importado" : "Editar lote"} subtitulo="Datos del lote, su foto y el código para el escáner." alto={60} />
      <CampoTexto etiqueta="Código del lote" value={datos.codigo} onChangeText={(t) => cambiar("codigo", t)} error={errores.codigo} autoCapitalize="characters" placeholder="LOTE-ESP-001" />
      <CampoTexto etiqueta="Producto" value={datos.producto} onChangeText={(t) => cambiar("producto", t)} error={errores.producto} autoCapitalize="sentences" />
      <CampoTexto etiqueta="Origen" value={datos.origen} onChangeText={(t) => cambiar("origen", t)} error={errores.origen} autoCapitalize="words" />
      <CampoTexto etiqueta="Cantidad total de ovas" value={datos.cantidadTotal} onChangeText={(t) => cambiar("cantidadTotal", t)} error={errores.cantidadTotal} keyboardType="number-pad" placeholder="200000" />
      <CampoTexto etiqueta="Precio por unidad (USD)" value={datos.precioUnitario} onChangeText={(t) => cambiar("precioUnitario", t)} error={errores.precioUnitario} keyboardType="decimal-pad" placeholder="0.045" />
      <CampoTexto etiqueta="Fecha de importación (AAAA-MM-DD)" value={datos.fechaImportacion} onChangeText={(t) => cambiar("fechaImportacion", formatearFecha(t))} error={errores.fechaImportacion} placeholder="2026-12-01" keyboardType="number-pad" />
      <CampoTexto etiqueta="Llegada estimada (AAAA-MM-DD)" value={datos.fechaLlegadaEstimada} onChangeText={(t) => cambiar("fechaLlegadaEstimada", formatearFecha(t))} error={errores.fechaLlegadaEstimada} placeholder="2026-12-15" keyboardType="number-pad" />
      <Chips
        etiqueta="Estado"
        valor={datos.estado}
        onChange={(v) => cambiar("estado", v)}
        opciones={ESTADOS_LOTE.map((e) => ({ valor: e, texto: e.replace("_", " ") }))}
        error={errores.estado}
      />
      <CampoTexto etiqueta="Documentación sanitaria / permisos (referencia)" value={datos.docSanitaria} onChangeText={(t) => cambiar("docSanitaria", t)} multiline autoCapitalize="sentences" />

      {/* Semana 7: foto del lote (cámara o galería). Se sube al pulsar Guardar. */}
      <PanelFoto
        etiqueta={fotoPendiente ? "Foto del lote (nueva, se sube al guardar)" : "Foto del lote"}
        uri={fotoPendiente?.uri ?? fotoActual}
        alElegir={(foto) => setFotoPendiente({ uri: foto.uri, nombre: foto.nombre, tipo: foto.tipo, base64: foto.base64 })}
        error={errores.foto}
      />

      {id !== undefined ? (
        <View style={styles.bloque}>
          <Text style={styles.subtitulo}>Código para el escáner</Text>
          <Text style={styles.enlace} selectable>{enlaceDeLote(id)}</Text>
          <Text style={styles.ayuda}>Genera un QR con este texto (cualquier generador en línea) y pégalo en la caja del lote.</Text>
          <Boton
            titulo="Compartir lote"
            variante="borde"
            onPress={() =>
              void servicioCompartir.compartir(
                mensajeDeLote({ id, codigo: datos.codigo, producto: datos.producto, disponible: Number(datos.cantidadTotal) || 0, precioUnitario: Number(datos.precioUnitario) || 0, fechaLlegadaEstimada: datos.fechaLlegadaEstimada }),
              )
            }
          />
        </View>
      ) : null}

      {errorGeneral ? <Text style={styles.error}>{errorGeneral}</Text> : null}
      <Boton titulo={id === undefined ? "Guardar lote" : "Guardar cambios"} onPress={guardar} cargando={guardando} />
      {id !== undefined ? <Boton titulo="Eliminar lote" variante="peligro" onPress={confirmarEliminar} /> : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  pantalla: { flex: 1, backgroundColor: colores.fondo },
  contenido: { padding: 16, gap: 14 },
  centro: { flex: 1, alignItems: "center", justifyContent: "center", padding: 24 },
  texto: { color: colores.textoSuave, fontSize: 16, textAlign: "center" },
  error: { color: colores.error, fontSize: 14 },
  bloque: { gap: 8, backgroundColor: colores.superficie, borderWidth: 1, borderColor: colores.borde, borderRadius: 12, padding: 14 },
  subtitulo: { fontSize: 14, fontWeight: "700", color: colores.primario },
  enlace: { fontSize: 13, color: colores.texto, fontFamily: "monospace" },
  ayuda: { fontSize: 12, color: colores.textoSuave },
});
