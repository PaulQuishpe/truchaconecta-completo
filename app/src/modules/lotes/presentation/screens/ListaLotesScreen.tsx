import { useRouter } from "expo-router";
import { useState } from "react";
import { ActivityIndicator, FlatList, StyleSheet, Text, TextInput, View } from "react-native";

import { useAuth } from "@/modules/auth/presentation/AuthContext";
import { Boton } from "@/shared/components/Boton";
import { colores } from "@/shared/theme/colores";

import type { Lote } from "../../domain/entities/Lote";
import { LoteCard } from "../components/LoteCard";
import { useLotes } from "../hooks/useLotes";

export function ListaLotesScreen() {
  const router = useRouter();
  const { esAdmin } = useAuth();
  const { lotes, cargando, refrescando, error, refrescar } = useLotes();
  const [busqueda, setBusqueda] = useState("");

  const texto = busqueda.trim().toLowerCase();
  const visibles = lotes.filter(
    (l) => l.codigo.toLowerCase().includes(texto) || l.producto.toLowerCase().includes(texto),
  );

  // El administrador edita el lote; el negociante lo reserva.
  function abrir(lote: Lote) {
    if (esAdmin) router.push({ pathname: "/lotes/[id]", params: { id: lote.id } });
    else router.push({ pathname: "/reservas/nueva", params: { loteId: lote.id } });
  }

  if (cargando) {
    return (
      <View style={styles.centro}>
        <ActivityIndicator size="large" color={colores.primario} />
      </View>
    );
  }

  return (
    <View style={styles.pantalla}>
      <TextInput
        style={styles.buscador}
        placeholder="Buscar por código o producto"
        placeholderTextColor={colores.textoSuave}
        value={busqueda}
        onChangeText={setBusqueda}
        autoCapitalize="none"
        accessibilityLabel="Buscar lotes"
      />
      <FlatList
        data={visibles}
        keyExtractor={(l) => l.id}
        renderItem={({ item }) => <LoteCard lote={item} onPress={() => abrir(item)} />}
        ItemSeparatorComponent={() => <View style={styles.separador} />}
        // Si la carga falla, el error se muestra aquí y el botón de abajo sigue disponible.
        ListEmptyComponent={
          error ? (
            <Text style={styles.error}>{error}{"\n\n"}Desliza hacia abajo para reintentar.</Text>
          ) : (
            <Text style={styles.vacio}>
              {esAdmin ? "Aún no hay lotes. Usa el botón «Registrar lote»." : "Aún no hay lotes disponibles."}
            </Text>
          )
        }
        contentContainerStyle={styles.lista}
        refreshing={refrescando}
        onRefresh={refrescar}
      />
      {esAdmin ? (
        <View style={styles.pie}>
          <Boton titulo="Registrar lote" onPress={() => router.push("/lotes/nuevo")} />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  pantalla: { flex: 1, backgroundColor: colores.fondo },
  centro: { flex: 1, alignItems: "center", justifyContent: "center", padding: 24 },
  buscador: {
    margin: 16,
    marginBottom: 0,
    backgroundColor: colores.superficie,
    borderWidth: 1,
    borderColor: colores.borde,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 16,
    color: colores.texto,
  },
  lista: { padding: 16, flexGrow: 1 },
  separador: { height: 12 },
  vacio: { textAlign: "center", color: colores.textoSuave, marginTop: 32 },
  error: { textAlign: "center", color: colores.error, fontSize: 15, marginTop: 32 },
  pie: { padding: 16 },
});
