import { useRouter } from "expo-router";
import { useState } from "react";
import { Image, ScrollView, StyleSheet, Text, View } from "react-native";

import { Boton } from "@/shared/components/Boton";
import { CampoTexto } from "@/shared/components/CampoTexto";
import { mensajeDeError } from "@/shared/errores";
import { colores } from "@/shared/theme/colores";
import { imagenes } from "@/shared/theme/imagenes";

import type { ErroresLogin } from "../../domain/rules/validarAuth";
import { useAuth } from "../AuthContext";

export function LoginScreen() {
  const router = useRouter();
  const { iniciarSesion } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errores, setErrores] = useState<ErroresLogin>({});
  const [errorGeneral, setErrorGeneral] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  async function entrar() {
    setEnviando(true);
    setErrorGeneral(null);
    try {
      const resultado = await iniciarSesion({ email, password });
      if (!resultado.ok) setErrores(resultado.errores);
      // Si salió bien, la navegación cambia sola al detectar el perfil.
    } catch (e) {
      setErrorGeneral(mensajeDeError(e));
    } finally {
      setEnviando(false);
    }
  }

  return (
    <ScrollView style={styles.pantalla} contentContainerStyle={styles.contenido} keyboardShouldPersistTaps="handled">
      <Image source={imagenes.truchaSalto} style={styles.hero} resizeMode="contain" accessibilityLabel="Trucha arcoíris saltando" />
      <Text style={styles.titulo}>TruchaConecta</Text>
      <Text style={styles.subtitulo}>Ovas de trucha desde España hasta tu criadero</Text>
      <View style={styles.tarjeta}>
      <CampoTexto
        etiqueta="Correo"
        value={email}
        onChangeText={setEmail}
        error={errores.email}
        keyboardType="email-address"
        placeholder="correo@ejemplo.com"
      />
      <CampoTexto
        etiqueta="Contraseña"
        value={password}
        onChangeText={setPassword}
        error={errores.password}
        secureTextEntry
        placeholder="Tu contraseña"
      />
      {errorGeneral ? <Text style={styles.error}>{errorGeneral}</Text> : null}
      <Boton titulo="Ingresar" onPress={entrar} cargando={enviando} />
      <Boton titulo="Crear cuenta de negociante" variante="borde" onPress={() => router.push("/registro")} />
      </View>
      <Text style={styles.pie}>Ovas embrionadas certificadas · Importación directa desde España</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  pantalla: { flex: 1, backgroundColor: colores.fondo },
  contenido: { padding: 24, paddingTop: 36, gap: 12 },
  hero: { width: "100%", height: 210, alignSelf: "center" },
  titulo: { fontSize: 34, fontWeight: "900", color: colores.primarioOscuro, textAlign: "center" },
  subtitulo: { fontSize: 15, color: colores.textoSuave, marginBottom: 8, textAlign: "center" },
  tarjeta: {
    gap: 14,
    backgroundColor: colores.superficie,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colores.borde,
    padding: 18,
    shadowColor: "#0B3B47",
    shadowOpacity: 0.12,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 3,
  },
  pie: { textAlign: "center", fontSize: 12, color: colores.textoSuave, marginTop: 8 },
  error: { color: colores.error, fontSize: 14 },
});
