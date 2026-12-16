import { StyleSheet, Text, View } from "react-native";

import { Boton } from "@/shared/components/Boton";
import { Encabezado } from "@/shared/components/Encabezado";
import { colores } from "@/shared/theme/colores";
import { imagenes } from "@/shared/theme/imagenes";

import { useAuth } from "../AuthContext";

export function PerfilScreen() {
  const { perfil, esAdmin, cerrarSesion } = useAuth();
  if (!perfil) return null;

  return (
    <View style={styles.pantalla}>
      <Encabezado imagen={imagenes.trucha} titulo={perfil.nombre} subtitulo={esAdmin ? "Administrador / Importador" : "Negociante · " + (perfil.negocio || "criadero")} />
      {!esAdmin ? <Text style={styles.ayuda}>Solo el administrador puede registrar lotes.</Text> : null}
      <View style={styles.ficha}>
        <Fila etiqueta="Correo" valor={perfil.email} />
        <Fila etiqueta="Teléfono" valor={perfil.telefono || "—"} />
        <Fila etiqueta="Negocio" valor={perfil.negocio || "—"} />
      </View>
      <Boton titulo="Cerrar sesión" variante="peligro" onPress={() => void cerrarSesion()} />
    </View>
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
  pantalla: { flex: 1, backgroundColor: colores.fondo, padding: 24, gap: 14 },
  nombre: { fontSize: 24, fontWeight: "800", color: colores.texto },
  rol: { fontSize: 15, fontWeight: "700", color: colores.primario },
  ayuda: { fontSize: 13, color: colores.textoSuave },
  ficha: { backgroundColor: colores.superficie, borderWidth: 1, borderColor: colores.borde, borderRadius: 12, padding: 14, gap: 8 },
  fila: { flexDirection: "row", justifyContent: "space-between", gap: 12 },
  etiqueta: { color: colores.textoSuave, fontSize: 14 },
  valor: { color: colores.texto, fontSize: 14, fontWeight: "600", flexShrink: 1, textAlign: "right" },
});
