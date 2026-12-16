/**
 * PANTALLA: escáner de códigos QR y de barras.
 *
 * TEORÍA — Flujo:
 *  1. Se pide permiso de cámara (useCameraPermissions).
 *  2. CameraView muestra la vista previa y llama a onBarcodeScanned VARIAS veces por segundo
 *     mientras el código esté a la vista. Por eso se usa un "seguro" (useRef) que procesa
 *     solo la primera lectura.
 *  3. interpretarCodigo (lógica pura) decide: abrir un lote o buscar el texto.
 */
import { CameraView, useCameraPermissions, type BarcodeScanningResult, type BarcodeType } from "expo-camera";
import { useRouter } from "expo-router";
import { useRef } from "react";
import { Image, Linking, StyleSheet, Text, View } from "react-native";

import { useAuth } from "@/modules/auth/presentation/AuthContext";
import { Boton } from "@/shared/components/Boton";
import { colores } from "@/shared/theme/colores";
import { imagenes } from "@/shared/theme/imagenes";

import { haptico } from "../../composicion";
import { interpretarCodigo } from "../../domain/logica/interpretarCodigo";

// QR y los códigos de barras más comunes en productos, cajas y boletos.
const TIPOS: BarcodeType[] = ["qr", "ean13", "ean8", "upc_a", "code128", "code39"];

export function PantallaEscaner() {
  const router = useRouter();
  const { esAdmin } = useAuth();
  const [permiso, pedirPermiso] = useCameraPermissions();
  // useRef (y no useState): el seguro debe cambiar AL INSTANTE, sin esperar un nuevo render.
  const leido = useRef(false);

  function alEscanear({ data }: BarcodeScanningResult) {
    if (leido.current) return; // ya se procesó este código
    const codigo = interpretarCodigo(data);
    if (codigo.tipo === "vacio") return;
    leido.current = true;
    void haptico.exito(); // vibración: confirma la lectura

    if (codigo.tipo === "lote") {
      // replace (no push): al pulsar Atrás no se vuelve al escáner.
      if (esAdmin) router.replace({ pathname: "/lotes/[id]", params: { id: codigo.id } });
      else router.replace({ pathname: "/reservas/nueva", params: { loteId: codigo.id } });
    } else {
      router.replace({ pathname: "/", params: { buscar: codigo.texto } });
    }
  }

  // Estado 1: todavía no se sabe si hay permiso.
  if (!permiso) return <View style={styles.centro} />;

  // Estado 2: sin permiso. Si eligió "no volver a preguntar", solo se arregla en Ajustes.
  if (!permiso.granted) {
    return (
      <View style={styles.centro}>
        <View style={styles.caja}>
          <Image source={imagenes.trucha} style={styles.imagen} resizeMode="contain" />
          <Text style={styles.texto}>Necesitamos la cámara para escanear códigos QR y de barras.</Text>
          {permiso.canAskAgain ? (
            <Boton titulo="Permitir cámara" onPress={() => void pedirPermiso()} />
          ) : (
            <Boton titulo="Abrir Ajustes" onPress={() => void Linking.openSettings()} />
          )}
          <Boton titulo="Volver" variante="borde" onPress={() => router.back()} />
        </View>
      </View>
    );
  }

  // Estado 3: con permiso, se muestra la cámara.
  return (
    <View style={styles.pantalla}>
      <CameraView style={styles.camara} facing="back" barcodeScannerSettings={{ barcodeTypes: TIPOS }} onBarcodeScanned={alEscanear} />
      <View style={styles.pie}>
        <Text style={styles.ayuda}>Apunta al QR de un lote (truchaconecta://lote/…) o a un código de barras.</Text>
        <Boton titulo="Cancelar" variante="borde" onPress={() => router.back()} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  pantalla: { flex: 1, backgroundColor: "#000" },
  camara: { flex: 1 },
  pie: { padding: 16, gap: 10, backgroundColor: colores.fondo },
  ayuda: { fontSize: 13, color: colores.textoSuave },
  centro: { flex: 1, justifyContent: "center", padding: 24, backgroundColor: colores.fondo },
  caja: { gap: 14 },
  imagen: { width: "100%", height: 140 },
  texto: { fontSize: 15, color: colores.texto },
});
