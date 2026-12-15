import { ActivityIndicator, Alert, ScrollView, StyleSheet, Text, View } from "react-native";

import { useAuth } from "@/modules/auth/presentation/AuthContext";
import { Boton } from "@/shared/components/Boton";
import { CampoTexto } from "@/shared/components/CampoTexto";
import { Chips } from "@/shared/components/Chips";
import { formatearFecha } from "@/shared/formatos";
import { colores } from "@/shared/theme/colores";

import { ESTADOS_LOTE } from "../../domain/entities/Lote";
import { useFormularioLote } from "../hooks/useFormularioLote";

export function FormularioLoteScreen({ id }: { id?: string }) {
  const { esAdmin } = useAuth();
  const { datos, errores, errorGeneral, cargando, guardando, cambiar, guardar, eliminar } = useFormularioLote(id);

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
});
