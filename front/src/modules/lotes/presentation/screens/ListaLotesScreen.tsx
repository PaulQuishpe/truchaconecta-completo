import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect } from "react";
import { ActivityIndicator, FlatList, Image, StyleSheet, Text, TextInput, View } from "react-native";

import { useAuth } from "@/modules/auth/presentation/AuthContext";
import { haptico } from "@/modules/perifericos/composicion";
import { useSacudida } from "@/modules/perifericos/presentation/hooks/useSacudida";
import { Boton } from "@/shared/components/Boton";
import { Chips } from "@/shared/components/Chips";
import { Encabezado } from "@/shared/components/Encabezado";
import { colores } from "@/shared/theme/colores";
import { imagenes } from "@/shared/theme/imagenes";

import { ESTADOS_LOTE, type EstadoLote, type Lote } from "../../domain/entities/Lote";
import { LoteCard } from "../components/LoteCard";
import { useLotesPaginados } from "../hooks/useLotesPaginados";

type FiltroEstado = "todos" | EstadoLote;
const OPCIONES_ESTADO: { valor: FiltroEstado; texto: string }[] = [
  { valor: "todos", texto: "Todos" },
  ...ESTADOS_LOTE.map((e) => ({ valor: e, texto: e.replace("_", " ") })),
];

export function ListaLotesScreen() {
  const router = useRouter();
  const { esAdmin } = useAuth();
  const l = useLotesPaginados();
  // Semana 7: el escáner de códigos de barras vuelve aquí con ?buscar=<número leído>.
  const { buscar } = useLocalSearchParams<{ buscar?: string }>();

  useEffect(() => {
    if (buscar) l.setTexto(buscar);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [buscar]);

  // Semana 7: sacudir el teléfono recarga la lista (con una vibración corta de confirmación).
  useSacudida(() => {
    void haptico.toque();
    void l.refrescar();
  });

  // El administrador edita el lote; el negociante lo reserva.
  function abrir(lote: Lote) {
    if (esAdmin) router.push({ pathname: "/lotes/[id]", params: { id: lote.id } });
    else router.push({ pathname: "/reservas/nueva", params: { loteId: lote.id } });
  }

  return (
    <View style={styles.pantalla}>
      <View style={styles.cabecera}>
        <TextInput
          style={styles.buscador}
          placeholder="Buscar por código o producto"
          placeholderTextColor={colores.textoSuave}
          value={l.texto}
          onChangeText={l.setTexto}
          autoCapitalize="none"
          accessibilityLabel="Buscar lotes"
        />
        <Chips
          opciones={OPCIONES_ESTADO}
          valor={l.estado ?? "todos"}
          onChange={(v) => l.setEstado(v === "todos" ? null : v)}
        />
        <Boton titulo="Escanear QR / barras" variante="borde" onPress={() => router.push("/escaner")} />
      </View>

      {l.cargando ? (
        <View style={styles.centro}>
          <ActivityIndicator size="large" color={colores.primario} />
        </View>
      ) : (
        <FlatList
          data={l.lotes}
          keyExtractor={(lote) => lote.id}
          renderItem={({ item }) => <LoteCard lote={item} onPress={() => abrir(item)} />}
          ItemSeparatorComponent={() => <View style={styles.separador} />}
          ListHeaderComponent={
            <View style={styles.encabezadoLista}>
              <Encabezado
                variante="banner"
                imagen={imagenes.bannerRio}
                titulo="Ovas de trucha arcoíris"
                subtitulo={esAdmin ? "Administra los lotes importados desde España" : "Elige un lote y reserva para tu criadero"}
                alto={140}
              />
              {l.lotes.length > 0 ? (
              <View style={styles.encabezadoLista}>
                {/* Si el servidor deja de responder con lotes ya cargados, el error se ve aquí. */}
                {l.error ? (
                  <View style={styles.aviso}>
                    <Text style={styles.avisoTexto}>{l.error}</Text>
                    <Boton titulo="Reintentar" variante="borde" onPress={() => void l.refrescar()} cargando={l.refrescando} />
                  </View>
                ) : null}
                <Text style={styles.contador}>{`${l.lotes.length} de ${l.total} lotes · sacude el teléfono para recargar`}</Text>
              </View>
              ) : null}
            </View>
          }
          // Si la carga falla, el error se muestra aquí y el botón de abajo sigue disponible.
          ListEmptyComponent={
            l.error ? (
              <View style={styles.aviso}>
                <Text style={styles.error}>{l.error}</Text>
                <Boton titulo="Reintentar" onPress={() => void l.refrescar()} cargando={l.refrescando} />
              </View>
            ) : (
              <View style={styles.vacioCaja}>
                <Image source={imagenes.truchaSalto} style={styles.vacioImagen} resizeMode="contain" />
                <Text style={styles.vacio}>
                  {l.texto || l.estado
                    ? "Ningún lote coincide con la búsqueda."
                    : esAdmin
                      ? "Aún no hay lotes. Usa el botón «Registrar lote»."
                      : "Aún no hay lotes disponibles."}
                </Text>
              </View>
            )
          }
          ListFooterComponent={l.cargandoMas ? <ActivityIndicator style={styles.pieLista} color={colores.primario} /> : undefined}
          // Semana 6: al acercarse al final se pide la página siguiente.
          onEndReached={() => void l.cargarSiguiente()}
          onEndReachedThreshold={0.4}
          contentContainerStyle={styles.lista}
          refreshing={l.refrescando}
          onRefresh={l.refrescar}
        />
      )}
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
  cabecera: { padding: 16, paddingBottom: 4, gap: 10 },
  centro: { flex: 1, alignItems: "center", justifyContent: "center", padding: 24 },
  buscador: {
    backgroundColor: colores.superficie,
    borderWidth: 1,
    borderColor: colores.borde,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 16,
    color: colores.texto,
  },
  encabezadoLista: { gap: 8 },
  aviso: { gap: 10, marginTop: 8, padding: 12, borderRadius: 10, borderWidth: 1, borderColor: colores.error, backgroundColor: "#FDECEE" },
  avisoTexto: { color: colores.error, fontSize: 14 },
  contador: { fontSize: 12, color: colores.textoSuave, marginBottom: 8 },
  lista: { padding: 16, paddingTop: 8, flexGrow: 1 },
  separador: { height: 12 },
  vacio: { textAlign: "center", color: colores.textoSuave, fontSize: 15 },
  vacioCaja: { alignItems: "center", gap: 6, marginTop: 8 },
  vacioImagen: { width: 200, height: 200 },
  error: { textAlign: "center", color: colores.error, fontSize: 15 },
  pieLista: { marginVertical: 16 },
  pie: { padding: 16 },
});
