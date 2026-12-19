import { useRouter } from "expo-router";
import { useState } from "react";
import { Image, ScrollView, StyleSheet, Text, View } from "react-native";

import { Boton } from "@/shared/components/Boton";
import { CampoTexto } from "@/shared/components/CampoTexto";
import { Selector } from "@/shared/components/Selector";
import { mensajeDeError } from "@/shared/errores";
import { colores } from "@/shared/theme/colores";
import { imagenes } from "@/shared/theme/imagenes";

import type { ErroresLogin, ModoIngreso } from "../../domain/rules/validarAuth";
import { useAuth } from "../AuthContext";

export function LoginScreen() {
  const router = useRouter();
  const { iniciarSesion } = useAuth();
  const [modo, setModo] = useState<ModoIngreso>("criadero");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errores, setErrores] = useState<ErroresLogin>({});
  const [errorGeneral, setErrorGeneral] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  async function entrar() {
    setEnviando(true);
    setErrorGeneral(null);
    try {
      setErrores({});
      const resultado = await iniciarSesion({ email, password, modo });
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
      <Text style={styles.subtitulo}>Alevines de trucha arcoíris, reservados para tu criadero</Text>
      <View style={styles.tarjeta}>
      <Text style={styles.pregunta}>¿Cómo ingresas?</Text>
      <Selector<ModoIngreso>
        opciones={[
          { valor: "criadero", texto: "🐟 Criadero", detalle: "Reservo alevines" },
          { valor: "admin", texto: "🚚 Administrador", detalle: "Importador" },
        ]}
        valor={modo}
        onChange={(m) => {
          setModo(m);
          setErrores({});
        }}
      />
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
        contrasena
        placeholder="Tu contraseña"
      />
      {errores.modo ? <Text style={styles.error}>{errores.modo}</Text> : null}
      {errorGeneral ? <Text style={styles.error}>{errorGeneral}</Text> : null}
      <Boton titulo={modo === "admin" ? "Ingresar como administrador" : "Ingresar como criadero"} onPress={entrar} cargando={enviando} />
      {modo === "criadero" ? (
        <Boton titulo="¿Eres criadero nuevo? Crea tu cuenta" variante="borde" onPress={() => router.push("/registro")} />
      ) : (
        <Text style={styles.nota}>La cuenta de administrador no se registra en la app: se crea al levantar el servidor (ADMIN_EMAIL en .env).</Text>
      )}
      </View>
      <Text style={styles.pie}>Alevines de importaciones con certificado sanitario · Avisos 15 días antes de cada entrega</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  pantalla: { flex: 1, backgroundColor: colores.fondo },
  contenido: { padding: 24, paddingTop: 36, gap: 12 },
  hero: { width: "100%", height: 150, alignSelf: "center" },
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
  pregunta: { fontSize: 15, fontWeight: "800", color: colores.texto },
  nota: { fontSize: 13, color: colores.textoSuave, textAlign: "center" },
});
