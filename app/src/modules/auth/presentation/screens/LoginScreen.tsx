import { useRouter } from "expo-router";
import { useState } from "react";
import { ScrollView, StyleSheet, Text } from "react-native";

import { Boton } from "@/shared/components/Boton";
import { CampoTexto } from "@/shared/components/CampoTexto";
import { mensajeDeError } from "@/shared/errores";
import { colores } from "@/shared/theme/colores";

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
      <Text style={styles.titulo}>TruchaConecta</Text>
      <Text style={styles.subtitulo}>Ovas de trucha desde España hasta tu criadero</Text>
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
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  pantalla: { flex: 1, backgroundColor: colores.fondo },
  contenido: { padding: 24, paddingTop: 80, gap: 16 },
  titulo: { fontSize: 30, fontWeight: "800", color: colores.primario },
  subtitulo: { fontSize: 15, color: colores.textoSuave, marginBottom: 12 },
  error: { color: colores.error, fontSize: 14 },
});
