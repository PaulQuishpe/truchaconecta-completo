/** CRIADERO: mis reservas activas (con su avance, prioridad y pagos) y enlace al historial de compras. */
import { useRouter } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { Cargando, ErrorConReintento, Vacio } from "@/shared/components/Estados";
import { Etiqueta } from "@/shared/components/Etiqueta";
import { Pantalla } from "@/shared/components/Pantalla";
import { Recuadro } from "@/shared/components/Aviso";
import { Boton } from "@/shared/components/Boton";
import { Tarjeta } from "@/shared/components/Tarjeta";
import { fechaCorta, miles } from "@/shared/formatos";
import { useCarga } from "@/shared/hooks/useCarga";
import { colores } from "@/shared/theme/colores";
import { imagenes } from "@/shared/theme/imagenes";

import { obtenerReservas } from "../../composicion";
import { debeConfirmar } from "../../domain/rules/reglasReserva";
import { ReservaCard } from "../components/ReservaCard";

export function MisReservasScreen() {
  const router = useRouter();
  const carga = useCarga(() => obtenerReservas.ejecutar());
  const activas = (carga.datos ?? []).filter((r) => r.estado !== "entregada" && r.estado !== "cancelada");
  // Las que YA deben confirmarse van en un aviso grande arriba, con su botón.
  const urgentes = activas.filter((r) => debeConfirmar(r));

  return (
    <Pantalla refrescando={carga.refrescando} alRefrescar={() => void carga.recargar()}>
      <View style={styles.chips}>
        <Etiqueta texto={`Activas · ${activas.length}`} tono="primario" />
        <Pressable onPress={() => router.push("/historial-compras")} accessibilityRole="button">
          <Etiqueta texto="Historial de compras ›" tono="gris" />
        </Pressable>
      </View>
      {urgentes.map((r) => (
        <Tarjeta key={`urgente-${r.id}`} estilo={styles.urgente}>
          <Text style={styles.urgenteTitulo}>⚠️ Confirma tu reserva</Text>
          <Text style={styles.urgenteTexto}>
            {miles(r.cantidad)} alevines de {r.loteCodigo} · entrega el {fechaCorta(r.fechaEntregaVenta)}. Elige dónde recibes y cómo pagas. Si no confirmas, otros criaderos pasan antes que tú.
          </Text>
          <Boton titulo="Confirmar ahora" variante="aviso" onPress={() => router.push({ pathname: "/reservas/confirmar/[id]", params: { id: r.id } })} />
        </Tarjeta>
      ))}
      {carga.cargando ? (
        <Cargando />
      ) : carga.error ? (
        <ErrorConReintento mensaje={carga.error} alReintentar={() => void carga.recargar()} />
      ) : activas.length === 0 ? (
        <Vacio imagen={imagenes.alevinesSaco} texto="No tienes reservas activas. Ve a «Alevines» y reserva los que necesites." />
      ) : (
        activas.map((r) => <ReservaCard key={r.id} reserva={r} alCambiar={() => void carga.recargar()} />)
      )}
      <Recuadro icono="ℹ️">Puedes cambiar la cantidad hasta que confirmes, y cancelar hasta que tus alevines salgan en camino. Solo tú ves tus reservas.</Recuadro>
      <Text style={styles.nota}>Jala hacia abajo para actualizar.</Text>
    </Pantalla>
  );
}

const styles = StyleSheet.create({
  chips: { flexDirection: "row", gap: 8, alignItems: "center" },
  nota: { textAlign: "center", fontSize: 12, color: colores.textoSuave },
  urgente: { backgroundColor: colores.avisoFondo, borderWidth: 1.5, borderColor: colores.avisoBorde, gap: 8 },
  urgenteTitulo: { fontSize: 18, fontWeight: "900", color: colores.avisoTexto },
  urgenteTexto: { fontSize: 14, color: colores.avisoTexto, lineHeight: 20 },
});
