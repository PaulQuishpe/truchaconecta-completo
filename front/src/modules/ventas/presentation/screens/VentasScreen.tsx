/**
 * PANTALLA PRINCIPAL ("Ventas").
 *  - Criadero: ventas ABIERTAS para reservar, aviso "Confirma tu reserva" y campanita de avisos.
 *  - Administrador: todas sus ventas (abiertas / terminadas) y el botón para publicar una.
 */
import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";

import { useAuth } from "@/modules/auth/presentation/AuthContext";
import { useNoLeidos } from "@/modules/avisos/presentation/hooks/useNoLeidos";
import { haptico } from "@/modules/perifericos/composicion";
import { useSacudida } from "@/modules/perifericos/presentation/hooks/useSacudida";
import { obtenerReservas } from "@/modules/reservas/composicion";
import { debeConfirmar } from "@/modules/reservas/domain/rules/reglasReserva";
import { Boton } from "@/shared/components/Boton";
import { Chips } from "@/shared/components/Chips";
import { Cargando, ErrorConReintento, Vacio } from "@/shared/components/Estados";
import { Pantalla } from "@/shared/components/Pantalla";
import { useCarga } from "@/shared/hooks/useCarga";
import { useDebounce } from "@/shared/hooks/useDebounce";
import { diasHasta, fechaCorta } from "@/shared/formatos";
import { colores } from "@/shared/theme/colores";
import { imagenes } from "@/shared/theme/imagenes";

import { buscarVentas } from "../../composicion";
import type { EstadoVenta } from "../../domain/entities/Venta";
import { VentaCard } from "../components/VentaCard";

type Filtro = "todas" | EstadoVenta;

export function VentasScreen() {
  const router = useRouter();
  const { perfil, esAdmin } = useAuth();
  const { buscar } = useLocalSearchParams<{ buscar?: string }>();
  const [texto, setTexto] = useState("");
  const [filtro, setFiltro] = useState<Filtro>("abierta");
  const textoEstable = useDebounce(texto, 400);
  const noLeidos = useNoLeidos();

  // El escáner de códigos de barras vuelve aquí con ?buscar=<número leído>.
  useEffect(() => {
    if (buscar) setTexto(buscar);
  }, [buscar]);

  const ventas = useCarga(
    () => buscarVentas.ejecutar({ texto: textoEstable, estado: esAdmin && filtro !== "todas" ? filtro : null }),
    [textoEstable, filtro, esAdmin],
  );
  // Criadero: sus reservas para mostrar el aviso "Confirma tu reserva".
  const reservas = useCarga(() => (esAdmin ? Promise.resolve([]) : obtenerReservas.ejecutar()), [esAdmin]);
  const porConfirmar = (reservas.datos ?? []).find((r) => debeConfirmar(r));

  // Sacudir el teléfono recarga la lista (con una vibración corta de confirmación).
  useSacudida(() => {
    void haptico.toque();
    void ventas.recargar();
  });

  return (
    <Pantalla
      refrescando={ventas.refrescando}
      alRefrescar={() => void ventas.recargar()}
      pie={esAdmin ? <Boton titulo="🐟 Publicar venta de alevines" variante="exito" onPress={() => router.push("/ventas/nueva")} /> : undefined}
    >
      <View style={styles.cabecera}>
        <View style={styles.saludo}>
          <Text style={styles.hola}>Hola, {perfil?.nombre.split(" ")[0]}{perfil?.negocio ? ` · ${perfil.negocio}` : ""}</Text>
          <Text style={styles.titulo} accessibilityRole="header">{esAdmin ? "Tus ventas de alevines" : "Alevines disponibles"}</Text>
        </View>
        {!esAdmin ? (
          <Pressable onPress={() => router.push("/avisos")} style={styles.campana} accessibilityRole="button" accessibilityLabel={`Avisos, ${noLeidos} sin leer`}>
            <Text style={styles.campanaIcono}>🔔</Text>
            {noLeidos > 0 ? <View style={styles.insignia}><Text style={styles.insigniaTexto}>{noLeidos}</Text></View> : null}
          </Pressable>
        ) : null}
      </View>

      {porConfirmar ? (
        <Pressable
          style={styles.alerta}
          onPress={() => router.push({ pathname: "/reservas/confirmar/[id]", params: { id: porConfirmar.id } })}
          accessibilityRole="button"
        >
          <Text style={styles.alertaIcono}>📅</Text>
          <View style={styles.flex}>
            <Text style={styles.alertaTitulo}>Confirma tu reserva</Text>
            <Text style={styles.alertaTexto}>
              {porConfirmar.loteCodigo} · entrega el {fechaCorta(porConfirmar.fechaEntregaVenta)} · faltan {Math.max(0, diasHasta(porConfirmar.fechaEntregaVenta))} días
            </Text>
          </View>
          <View style={styles.botonAlerta}><Text style={styles.botonAlertaTexto}>Confirmar ahora</Text></View>
        </Pressable>
      ) : null}

      <View style={styles.buscarFila}>
        <TextInput
          style={styles.buscador}
          placeholder="Buscar código, talla o país"
          placeholderTextColor={colores.textoSuave}
          value={texto}
          onChangeText={setTexto}
          autoCapitalize="none"
          accessibilityLabel="Buscar ventas"
        />
        <Pressable style={styles.qr} onPress={() => router.push("/escaner")} accessibilityRole="button" accessibilityLabel="Escanear código QR o de barras">
          <Text style={styles.qrTexto}>▦</Text>
        </Pressable>
      </View>
      {esAdmin ? (
        <Chips
          opciones={[{ valor: "abierta", texto: "Abiertas" }, { valor: "cerrada", texto: "Terminadas" }, { valor: "todas", texto: "Todas" }]}
          valor={filtro}
          onChange={(v) => setFiltro(v as Filtro)}
        />
      ) : (
        <Text style={styles.seccion}>Toca «Reservar» en los alevines que te interesen. Pagas después, al confirmar.</Text>
      )}

      {ventas.cargando ? (
        <Cargando />
      ) : ventas.error ? (
        <ErrorConReintento mensaje={ventas.error} alReintentar={() => void ventas.recargar()} />
      ) : (ventas.datos ?? []).length === 0 ? (
        <Vacio
          imagen={imagenes.alevinesSaco}
          texto={texto ? (esAdmin ? "Ninguna venta coincide con la búsqueda." : "No hay alevines que coincidan con la búsqueda.") : esAdmin ? "Aún no publicas ventas. Usa «Publicar venta de alevines»." : "Por ahora no hay alevines disponibles. Te avisaremos cuando lleguen."}
        />
      ) : (
        (ventas.datos ?? []).map((v) => (
          <VentaCard
            key={v.id}
            venta={v}
            admin={esAdmin}
            onPress={() => router.push({ pathname: "/ventas/[id]", params: { id: v.id } })}
            alReservar={esAdmin ? undefined : () => router.push({ pathname: "/reservas/nueva", params: { ventaId: v.id } })}
          />
        ))
      )}
    </Pantalla>
  );
}

const styles = StyleSheet.create({
  cabecera: { flexDirection: "row", alignItems: "center", gap: 12, paddingTop: 8 },
  saludo: { flex: 1 },
  hola: { fontSize: 15, color: colores.textoSuave },
  titulo: { fontSize: 25, fontWeight: "900", color: colores.texto },
  campana: { width: 48, height: 48, borderRadius: 24, backgroundColor: colores.superficie, borderWidth: 1, borderColor: colores.borde, alignItems: "center", justifyContent: "center" },
  campanaIcono: { fontSize: 22 },
  insignia: { position: "absolute", top: 2, right: 2, minWidth: 20, height: 20, borderRadius: 10, backgroundColor: "#C2410C", alignItems: "center", justifyContent: "center", paddingHorizontal: 4 },
  insigniaTexto: { color: "#FFFFFF", fontSize: 11, fontWeight: "900" },
  alerta: { flexDirection: "row", alignItems: "center", gap: 10, backgroundColor: colores.avisoFondo, borderWidth: 1, borderColor: colores.avisoBorde, borderRadius: 16, padding: 12 },
  alertaIcono: { fontSize: 24 },
  alertaTitulo: { fontSize: 15, fontWeight: "900", color: colores.avisoTexto },
  alertaTexto: { fontSize: 13, color: colores.avisoTexto },
  botonAlerta: { backgroundColor: colores.botonNaranja, borderRadius: 10, paddingHorizontal: 10, paddingVertical: 8 },
  botonAlertaTexto: { color: "#FFFFFF", fontWeight: "900", fontSize: 13 },
  flex: { flex: 1 },
  buscarFila: { flexDirection: "row", gap: 10 },
  buscador: { flex: 1, height: 50, backgroundColor: colores.superficie, borderWidth: 1.5, borderColor: colores.borde, borderRadius: 14, paddingHorizontal: 14, fontSize: 16, color: colores.texto },
  qr: { width: 50, height: 50, borderRadius: 14, backgroundColor: colores.primario, alignItems: "center", justifyContent: "center" },
  qrTexto: { color: "#FFFFFF", fontSize: 24 },
  seccion: { fontSize: 13, fontWeight: "700", color: colores.textoSuave },
});
