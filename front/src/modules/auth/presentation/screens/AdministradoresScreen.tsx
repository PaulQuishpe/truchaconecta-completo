/**
 * PANTALLA «Administradores» (solo admin): ver quiénes administran y dar de alta a otro.
 *
 * Por seguridad, el registro público SIEMPRE crea criaderos. Un administrador nuevo solo lo
 * puede crear otro administrador desde aquí (y el servidor lo vuelve a comprobar: 403 si no).
 */
import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";

import { ErrorApi } from "@/core/api/clienteApi";
import { Recuadro } from "@/shared/components/Aviso";
import { useAvisador } from "@/shared/components/Avisador";
import { Boton } from "@/shared/components/Boton";
import { CampoTexto } from "@/shared/components/CampoTexto";
import { Cargando, ErrorConReintento } from "@/shared/components/Estados";
import { Pantalla } from "@/shared/components/Pantalla";
import { Tarjeta } from "@/shared/components/Tarjeta";
import { mensajeDeError } from "@/shared/errores";
import { useCarga } from "@/shared/hooks/useCarga";
import { colores } from "@/shared/theme/colores";

import { crearAdministrador, listarAdministradores } from "../../composicion";
import type { DatosAdministrador, ErroresAdministrador } from "../../domain/rules/validarAuth";
import { useAuth } from "../AuthContext";

const VACIO: DatosAdministrador = { nombre: "", email: "", password: "", telefono: "" };

export function AdministradoresScreen() {
  const { perfil } = useAuth();
  const { mostrar } = useAvisador();
  const lista = useCarga(() => listarAdministradores.ejecutar(), []);
  const [datos, setDatos] = useState<DatosAdministrador>(VACIO);
  const [errores, setErrores] = useState<ErroresAdministrador>({});
  const [errorGeneral, setErrorGeneral] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  const cambiar = (campo: keyof DatosAdministrador) => (valor: string) => setDatos((d) => ({ ...d, [campo]: valor }));

  async function crear() {
    setEnviando(true);
    setErrorGeneral(null);
    try {
      const r = await crearAdministrador.ejecutar(datos);
      if (!r.ok) {
        setErrores(r.errores);
        return;
      }
      setErrores({});
      setDatos(VACIO);
      lista.setDatos((actual) => [...(actual ?? []), r.perfil]);
      mostrar(`${r.perfil.nombre} ya es administrador ✅`, { detalle: `Ingresa eligiendo «Administrador» con ${r.perfil.email}.` });
    } catch (e) {
      if (e instanceof ErrorApi && Object.keys(e.campos).length > 0) setErrores(e.campos as ErroresAdministrador);
      else setErrorGeneral(mensajeDeError(e));
    } finally {
      setEnviando(false);
    }
  }

  return (
    <Pantalla refrescando={lista.refrescando} alRefrescar={lista.recargar}>
      <Text style={styles.titulo}>Quiénes administran</Text>
      {lista.cargando ? <Cargando /> : null}
      {lista.error ? <ErrorConReintento mensaje={lista.error} alReintentar={lista.recargar} /> : null}
      {(lista.datos ?? []).map((a) => (
        <Tarjeta key={a.id}>
          <Text style={styles.nombre}>🚚 {a.nombre}{a.id === perfil?.id ? "  (tú)" : ""}</Text>
          <Text style={styles.detalle}>{a.email}{a.telefono ? ` · ${a.telefono}` : ""}</Text>
        </Tarjeta>
      ))}

      <Text style={[styles.titulo, styles.separado]}>Agregar administrador</Text>
      <Recuadro icono="🔒">
        Úsalo para un socio o empleado del importador. Los criaderos se registran solos desde «Crea tu cuenta»: esa opción nunca da permisos de administrador.
      </Recuadro>
      <View style={styles.formulario}>
        <CampoTexto etiqueta="Nombre completo" value={datos.nombre} onChangeText={cambiar("nombre")} error={errores.nombre} autoCapitalize="words" />
        <CampoTexto etiqueta="Correo" value={datos.email} onChangeText={cambiar("email")} error={errores.email} keyboardType="email-address" autoCapitalize="none" />
        <CampoTexto etiqueta="Contraseña inicial (mínimo 8, no solo números)" value={datos.password} onChangeText={cambiar("password")} error={errores.password} contrasena />
        <CampoTexto etiqueta="Teléfono" value={datos.telefono} onChangeText={cambiar("telefono")} error={errores.telefono} keyboardType="phone-pad" />
        {errorGeneral ? <Text style={styles.error}>{errorGeneral}</Text> : null}
        <Boton titulo="Crear administrador" variante="exito" onPress={crear} cargando={enviando} />
      </View>
    </Pantalla>
  );
}

const styles = StyleSheet.create({
  titulo: { fontSize: 18, fontWeight: "800", color: colores.texto },
  separado: { marginTop: 8 },
  nombre: { fontSize: 16, fontWeight: "700", color: colores.texto },
  detalle: { fontSize: 13, color: colores.textoSuave },
  formulario: { gap: 12 },
  error: { color: colores.error, fontSize: 14 },
});
