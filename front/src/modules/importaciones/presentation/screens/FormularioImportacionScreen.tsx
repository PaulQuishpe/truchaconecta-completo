/**
 * ADMINISTRADOR: registrar o editar una importación (alevines obtenidos -> mortalidad).
 * Al guardar una NUEVA pregunta «¿Publicar la venta ahora?» y abre el formulario de venta ya lleno:
 * importación → venta en un solo recorrido.
 */
import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { StyleSheet, Text, View } from "react-native";

import { haptico } from "@/modules/perifericos/composicion";
import { ErrorApi } from "@/core/api/clienteApi";
import { Recuadro } from "@/shared/components/Aviso";
import { Ayuda } from "@/shared/components/Ayuda";
import { useAvisador } from "@/shared/components/Avisador";
import { Boton } from "@/shared/components/Boton";
import { CampoFecha } from "@/shared/components/CampoFecha";
import { CampoTexto } from "@/shared/components/CampoTexto";
import { Cargando } from "@/shared/components/Estados";
import { Pantalla } from "@/shared/components/Pantalla";
import { confirmar } from "@/shared/dialogo";
import { mensajeDeError, resumenErrores } from "@/shared/errores";
import { miles } from "@/shared/formatos";
import { useCarga } from "@/shared/hooks/useCarga";
import { colores } from "@/shared/theme/colores";

import { actualizarImportacion, obtenerImportacion, registrarImportacion } from "../../composicion";
import {
  datosDeImportacion,
  IMPORTACION_VACIA,
  mortalidadEstimada,
  type DatosImportacion,
  type ErroresImportacion,
} from "../../domain/rules/validarImportacion";

export function FormularioImportacionScreen({ id }: { id?: string }) {
  const router = useRouter();
  const { mostrar } = useAvisador();
  const carga = useCarga(() => (id ? obtenerImportacion.ejecutar(id) : Promise.resolve(null)), [id]);
  const [datos, setDatos] = useState<DatosImportacion>(IMPORTACION_VACIA);
  const [errores, setErrores] = useState<ErroresImportacion>({});
  const [general, setGeneral] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);

  useEffect(() => {
    if (carga.datos) setDatos(datosDeImportacion(carga.datos.importacion));
  }, [carga.datos]);

  const cambiar = (campo: keyof DatosImportacion, valor: string) => {
    setDatos((d) => ({ ...d, [campo]: valor }));
    setErrores((e) => ({ ...e, [campo]: undefined }));
  };

  async function guardar() {
    setGeneral(null);
    setGuardando(true);
    try {
      const r = id ? await actualizarImportacion.ejecutar(id, datos) : await registrarImportacion.ejecutar(datos);
      if (!r.ok) {
        setErrores(r.errores);
        setGeneral(resumenErrores(r.errores));
        void haptico.error();
        return;
      }
      void haptico.exito();
      if (id) {
        mostrar("Importación guardada ✅");
        router.replace({ pathname: "/importaciones/[id]", params: { id: r.importacion.id } });
        return;
      }
      const publicar = await confirmar(
        `Importación ${r.importacion.codigo} guardada ✅`,
        `¿Quieres publicar ahora la venta de sus ${miles(r.importacion.sinAsignar)} alevines? Los criaderos recibirán el aviso.`,
        { si: "Sí, publicar venta", no: "Más tarde" },
      );
      if (publicar) router.replace({ pathname: "/ventas/nueva", params: { importacion: r.importacion.id } });
      else {
        mostrar(`Importación ${r.importacion.codigo} guardada ✅`, { detalle: "Puedes publicar la venta desde su detalle con «Crear venta»." });
        router.replace({ pathname: "/importaciones/[id]", params: { id: r.importacion.id } });
      }
    } catch (e) {
      if (e instanceof ErrorApi && Object.keys(e.campos).length) setErrores(e.campos as ErroresImportacion);
      setGeneral(mensajeDeError(e));
      void haptico.error();
    } finally {
      setGuardando(false);
    }
  }

  if (id && carga.cargando) return <Cargando />;
  const mortalidad = mortalidadEstimada(datos.cantidadOvas, datos.alevinesObtenidos);

  return (
    <Pantalla pie={<><Boton titulo={id ? "Guardar cambios" : "Guardar importación"} variante="exito" onPress={() => void guardar()} cargando={guardando} />{general ? <Text style={styles.error}>{general}</Text> : null}</>}>
      <View style={styles.dos}>
        <View style={styles.flex}><CampoTexto etiqueta="País de origen" value={datos.pais} onChangeText={(t) => cambiar("pais", t)} error={errores.pais} autoCapitalize="words" placeholder="Dinamarca" /></View>
        <View style={styles.flex}><CampoTexto etiqueta="Proveedor" value={datos.proveedor} onChangeText={(t) => cambiar("proveedor", t)} error={errores.proveedor} autoCapitalize="words" placeholder="AquaSearch" /></View>
      </View>
      <View style={styles.dos}>
        <View style={styles.flex}><CampoFecha etiqueta="Fecha de llegada" valor={datos.fechaLlegada} onChange={(f) => cambiar("fechaLlegada", f)} error={errores.fechaLlegada} /></View>
        <View style={styles.flex}><CampoTexto etiqueta="Cantidad de ovas" value={datos.cantidadOvas} onChangeText={(t) => cambiar("cantidadOvas", t)} error={errores.cantidadOvas} keyboardType="number-pad" placeholder="150000" /></View>
      </View>
      <View style={styles.dos}>
        <View style={styles.flex}><CampoTexto etiqueta="Costo total (USD)" value={datos.costo} onChangeText={(t) => cambiar("costo", t)} error={errores.costo} keyboardType="decimal-pad" placeholder="6750,00" /></View>
        <View style={styles.flex}><CampoTexto etiqueta="Certificado sanitario" value={datos.certificado} onChangeText={(t) => cambiar("certificado", t)} autoCapitalize="characters" placeholder="DK-2026-881" /></View>
      </View>
      <View style={styles.ayudaFila}>
        <Text style={styles.ayudaTexto}>¿Qué son los alevines obtenidos?</Text>
        <Ayuda titulo="Alevines obtenidos" texto="Cuántos alevines nacieron vivos de estas ovas. Con ese número la app calcula la mortalidad. Mientras no lo anotes, la app usa la cantidad de ovas como máximo para vender." />
      </View>
      <CampoTexto
        etiqueta="Alevines obtenidos (cuando eclosionen)"
        value={datos.alevinesObtenidos}
        onChangeText={(t) => cambiar("alevinesObtenidos", t)}
        error={errores.alevinesObtenidos}
        keyboardType="number-pad"
        placeholder="Déjalo vacío si aún no se sabe"
      />
      {mortalidad !== null ? <Recuadro icono="📉" tono="atencion">Mortalidad estimada: {String(mortalidad).replace(".", ",")} %</Recuadro> : null}
      <Recuadro icono="ℹ️">La importación no se muestra a los criaderos. Al guardarla te preguntamos si quieres publicar su venta de alevines. Los documentos se adjuntan en el detalle.</Recuadro>
    </Pantalla>
  );
}

const styles = StyleSheet.create({
  dos: { flexDirection: "row", gap: 10 },
  flex: { flex: 1 },
  error: { color: colores.error, fontSize: 14 },
  ayudaFila: { flexDirection: "row", alignItems: "center", gap: 8 },
  ayudaTexto: { fontSize: 13, color: colores.textoSuave },
});
