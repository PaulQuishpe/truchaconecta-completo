import { useState } from "react";
import { Alert, ScrollView, StyleSheet, Text } from "react-native";

import { Boton } from "@/shared/components/Boton";
import { Encabezado } from "@/shared/components/Encabezado";
import { CampoTexto } from "@/shared/components/CampoTexto";
import { ErrorApi } from "@/core/api/clienteApi";
import { mensajeDeError } from "@/shared/errores";
import { colores } from "@/shared/theme/colores";
import { imagenes } from "@/shared/theme/imagenes";

import type { ErroresRegistro } from "../../domain/rules/validarAuth";
import { useAuth } from "../AuthContext";

export function RegistroScreen() {
  const { registrar } = useAuth();
  const [datos, setDatos] = useState({ nombre: "", email: "", password: "", telefono: "", negocio: "" });
  const [errores, setErrores] = useState<ErroresRegistro>({});
  const [errorGeneral, setErrorGeneral] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  const cambiar = (campo: keyof typeof datos) => (valor: string) => setDatos((d) => ({ ...d, [campo]: valor }));

  async function crearCuenta() {
    setEnviando(true);
    setErrorGeneral(null);
    try {
      const resultado = await registrar(datos);
      if (!resultado.ok) {
        setErrores(resultado.errores);
      } else if (!resultado.perfil) {
        Alert.alert("Revisa tu correo", "Te enviamos un enlace para confirmar la cuenta. Luego inicia sesión.");
      }
    } catch (e) {
      // Semana 6: si el servidor devuelve errores por campo (400 o 409), se pintan junto a cada casilla.
      if (e instanceof ErrorApi && Object.keys(e.campos).length > 0) {
        setErrores(e.campos as ErroresRegistro);
        setErrorGeneral(null);
      } else {
        setErrorGeneral(mensajeDeError(e));
      }
    } finally {
      setEnviando(false);
    }
  }

  return (
    <ScrollView style={styles.pantalla} contentContainerStyle={styles.contenido} keyboardShouldPersistTaps="handled">
      <Encabezado imagen={imagenes.ovas} titulo="Únete a TruchaConecta" subtitulo="Reserva ovas embrionadas para tu criadero en minutos." />
      <Text style={styles.nota}>Las cuentas nuevas son de negociante. La cuenta de administrador la asigna el importador.</Text>
      <CampoTexto etiqueta="Nombre completo" value={datos.nombre} onChangeText={cambiar("nombre")} error={errores.nombre} autoCapitalize="words" />
      <CampoTexto etiqueta="Correo" value={datos.email} onChangeText={cambiar("email")} error={errores.email} keyboardType="email-address" />
      <CampoTexto etiqueta="Contraseña (mínimo 8, no solo números)" value={datos.password} onChangeText={cambiar("password")} error={errores.password} secureTextEntry />
      <CampoTexto etiqueta="Teléfono" value={datos.telefono} onChangeText={cambiar("telefono")} error={errores.telefono} keyboardType="phone-pad" />
      <CampoTexto etiqueta="Negocio o criadero" value={datos.negocio} onChangeText={cambiar("negocio")} error={errores.negocio} autoCapitalize="words" />
      {errorGeneral ? <Text style={styles.error}>{errorGeneral}</Text> : null}
      <Boton titulo="Crear cuenta" onPress={crearCuenta} cargando={enviando} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  pantalla: { flex: 1, backgroundColor: colores.fondo },
  contenido: { padding: 24, gap: 14 },
  nota: { fontSize: 13, color: colores.textoSuave },
  error: { color: colores.error, fontSize: 14 },
});
