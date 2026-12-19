import { useRouter } from "expo-router";
import { Image, ScrollView, StyleSheet, Text, View } from "react-native";

import { useBienvenida } from "@/modules/inicio/presentation/Bienvenida";
import { Boton } from "@/shared/components/Boton";
import { Encabezado } from "@/shared/components/Encabezado";
import { colores } from "@/shared/theme/colores";
import { imagenes } from "@/shared/theme/imagenes";

import { useAuth } from "../AuthContext";

export function PerfilScreen() {
  const { perfil, esAdmin, cerrarSesion } = useAuth();
  const router = useRouter();
  const { mostrarGuia } = useBienvenida();
  if (!perfil) return null;

  return (
    <ScrollView style={styles.pantalla} contentContainerStyle={styles.contenido}>
      <Encabezado imagen={imagenes.trucha} titulo={perfil.nombre} subtitulo={esAdmin ? "Administrador / Importador" : "Criadero · " + (perfil.negocio || "criadero")} />
      {esAdmin ? (
        <Boton titulo="👥 Administradores (agregar otro)" variante="borde" onPress={() => router.push("/administradores")} />
      ) : (
        <Boton titulo="Historial de compras" variante="borde" onPress={() => router.push("/historial-compras")} />
      )}
      <Text style={styles.ayuda}>
        🔔 Recibes avisos de nuevas ventas y 15 días antes de cada entrega. 🔒 La sesión se cierra tras 1 minuto sin uso y el token se guarda cifrado.
      </Text>
      <View style={styles.ficha}>
        <Fila etiqueta="Correo" valor={perfil.email} />
        <Fila etiqueta="Teléfono" valor={perfil.telefono || "—"} />
        <Fila etiqueta="Negocio" valor={perfil.negocio || "—"} />
      </View>
      <View style={styles.ciclo}>
        <Image source={imagenes.cicloVida} style={styles.cicloImagen} resizeMode="cover" accessibilityLabel="Ciclo de vida: ova, ova ojada, alevín con saco vitelino y alevín" />
        <Text style={styles.cicloTexto}>Ova → ova ojada → alevín con saco → alevín (lo que importamos y criamos)</Text>
      </View>
      <Boton titulo="❓ Ver la guía de nuevo" variante="secundario" onPress={mostrarGuia} />
      <Boton titulo="Cerrar sesión" variante="peligro" onPress={() => void cerrarSesion()} />
    </ScrollView>
  );
}

function Fila({ etiqueta, valor }: { etiqueta: string; valor: string }) {
  return (
    <View style={styles.fila}>
      <Text style={styles.etiqueta}>{etiqueta}</Text>
      <Text style={styles.valor}>{valor}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pantalla: { flex: 1, backgroundColor: colores.fondo },
  contenido: { padding: 24, gap: 14 },
  ciclo: { borderRadius: 12, overflow: "hidden", backgroundColor: colores.superficie, borderWidth: 1, borderColor: colores.borde },
  cicloImagen: { width: "100%", height: 96 },
  cicloTexto: { fontSize: 12, color: colores.textoSuave, textAlign: "center", paddingVertical: 6 },
  nombre: { fontSize: 24, fontWeight: "800", color: colores.texto },
  rol: { fontSize: 15, fontWeight: "700", color: colores.primario },
  ayuda: { fontSize: 13, color: colores.textoSuave },
  ficha: { backgroundColor: colores.superficie, borderWidth: 1, borderColor: colores.borde, borderRadius: 12, padding: 14, gap: 8 },
  fila: { flexDirection: "row", justifyContent: "space-between", gap: 12 },
  etiqueta: { color: colores.textoSuave, fontSize: 14 },
  valor: { color: colores.texto, fontSize: 14, fontWeight: "600", flexShrink: 1, textAlign: "right" },
});
