import { useRouter } from "expo-router";
import { useState } from "react";
import { ActivityIndicator, FlatList, Image, StyleSheet, Text, View } from "react-native";

import { useAuth } from "@/modules/auth/presentation/AuthContext";
import { Chips } from "@/shared/components/Chips";
import { Encabezado } from "@/shared/components/Encabezado";
import { colores } from "@/shared/theme/colores";
import { imagenes } from "@/shared/theme/imagenes";

import { ESTADOS_RESERVA, type EstadoReserva } from "../../domain/entities/Reserva";
import { ReservaCard } from "../components/ReservaCard";
import { ETIQUETA_ESTADO } from "../etiquetas";
import { useReservas } from "../hooks/useReservas";

type Filtro = "todas" | EstadoReserva;

export function ListaReservasScreen() {
  const router = useRouter();
  const { esAdmin } = useAuth();
  const { reservas, cargando, refrescando, error, refrescar } = useReservas();
  const [filtro, setFiltro] = useState<Filtro>("todas");

  const visibles = filtro === "todas" ? reservas : reservas.filter((r) => r.estado === filtro);

  if (cargando) {
    return (
      <View style={styles.centro}>
        <ActivityIndicator size="large" color={colores.primario} />
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.centro}>
        <Text style={styles.error}>{error}</Text>
      </View>
    );
  }

  return (
    <View style={styles.pantalla}>
      <View style={styles.filtros}>
        <Encabezado
          imagen={imagenes.ovas}
          titulo={esAdmin ? "Todas las reservas" : "Mis reservas"}
          subtitulo={`${reservas.length} ${reservas.length === 1 ? "reserva" : "reservas"} · desliza hacia abajo para actualizar`}
          alto={64}
        />
        <Chips
          valor={filtro}
          onChange={setFiltro}
          opciones={[
            { valor: "todas" as Filtro, texto: "Todas" },
            ...ESTADOS_RESERVA.map((e) => ({ valor: e as Filtro, texto: ETIQUETA_ESTADO[e] })),
          ]}
        />
      </View>
      <FlatList
        data={visibles}
        keyExtractor={(r) => r.id}
        renderItem={({ item }) => (
          <ReservaCard
            reserva={item}
            esAdmin={esAdmin}
            onPress={() => router.push({ pathname: "/reservas/[id]", params: { id: item.id } })}
          />
        )}
        ItemSeparatorComponent={() => <View style={styles.separador} />}
        ListEmptyComponent={
          <View style={styles.vacioCaja}>
            <Image source={imagenes.truchaSalto} style={styles.vacioImagen} resizeMode="contain" />
            <Text style={styles.vacio}>
              {esAdmin ? "No hay reservas con este filtro." : "Aún no tienes reservas. Elige un lote en la pestaña Lotes."}
            </Text>
          </View>
        }
        contentContainerStyle={styles.lista}
        refreshing={refrescando}
        onRefresh={refrescar}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  pantalla: { flex: 1, backgroundColor: colores.fondo },
  centro: { flex: 1, alignItems: "center", justifyContent: "center", padding: 24 },
  filtros: { padding: 16, paddingBottom: 0, gap: 12 },
  vacioCaja: { alignItems: "center", gap: 8, marginTop: 16 },
  vacioImagen: { width: 220, height: 220 },
  lista: { padding: 16 },
  separador: { height: 12 },
  vacio: { textAlign: "center", color: colores.textoSuave, fontSize: 15 },
  error: { color: colores.error, fontSize: 16, textAlign: "center" },
});
