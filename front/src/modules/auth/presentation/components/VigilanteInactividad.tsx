/**
 * COMPONENTE: envuelve las pantallas con sesión y la cierra tras un tiempo sin uso.
 *
 * - Cada toque (fase de captura, no roba el toque a los botones) reinicia el conteo.
 * - 15 segundos antes de cerrar muestra «¿Sigues ahí?» con cuenta regresiva y el botón
 *   «Sigo aquí»: así nadie pierde un formulario a medio llenar.
 * - Con AppState se detecta cuando la app vuelve de segundo plano.
 * - Al expirar: se borra el token (cerrarSesion) y se avisa con un mensaje claro.
 */
import { useEffect, useRef, useState, type ReactNode } from "react";
import { AppState, Modal, Platform, StyleSheet, Text, View } from "react-native";

import { Boton } from "@/shared/components/Boton";
import { avisar } from "@/shared/dialogo";
import { colores } from "@/shared/theme/colores";

import { minutosInactividad, TemporizadorInactividad } from "../../domain/logica/inactividad";

const AVISO_MS = 15_000;

type Props = { children: ReactNode; alExpirar: () => void; minutos?: number };

export function VigilanteInactividad({ children, alExpirar, minutos = minutosInactividad() }: Props) {
  const temporizador = useRef<TemporizadorInactividad | null>(null);
  const alExpirarRef = useRef(alExpirar);
  alExpirarRef.current = alExpirar;
  const [segundos, setSegundos] = useState<number | null>(null);

  useEffect(() => {
    const t = new TemporizadorInactividad(
      minutos * 60_000,
      () => {
        setSegundos(null);
        alExpirarRef.current();
        avisar("Sesión cerrada", `Por seguridad se cerró la sesión tras ${minutos === 1 ? "1 minuto" : `${minutos} minutos`} sin uso. Vuelve a iniciar sesión.`);
      },
      undefined,
      { avisoMs: AVISO_MS, alAvisar: () => setSegundos(Math.ceil(t.restanteMs() / 1000)) },
    );
    temporizador.current = t;
    t.iniciar();
    const sub = AppState.addEventListener("change", (estado) => {
      if (estado === "active") t.alVolverAlFrente();
    });
    // En el COMPUTADOR también cuentan el teclado y la rueda del ratón (no solo los clics).
    const usoWeb = () => {
      t.reiniciar();
      setSegundos(null);
    };
    if (Platform.OS === "web") {
      window.addEventListener("keydown", usoWeb);
      window.addEventListener("wheel", usoWeb, { passive: true });
    }
    return () => {
      sub.remove();
      t.detener();
      if (Platform.OS === "web") {
        window.removeEventListener("keydown", usoWeb);
        window.removeEventListener("wheel", usoWeb);
      }
    };
  }, [minutos]);

  // Cuenta regresiva mientras el aviso está visible.
  useEffect(() => {
    if (segundos === null) return;
    const id = setInterval(() => {
      const t = temporizador.current;
      if (t) setSegundos((s) => (s === null ? null : Math.ceil(t.restanteMs() / 1000)));
    }, 500);
    return () => clearInterval(id);
  }, [segundos === null]); // eslint-disable-line react-hooks/exhaustive-deps

  const seguir = () => {
    temporizador.current?.reiniciar();
    setSegundos(null);
  };

  return (
    <View
      style={{ flex: 1 }}
      onStartShouldSetResponderCapture={() => {
        temporizador.current?.reiniciar();
        if (segundos !== null) setSegundos(null);
        return false;
      }}
    >
      {children}
      <Modal visible={segundos !== null} transparent animationType="fade" onRequestClose={seguir}>
        <View style={styles.fondo}>
          <View style={styles.caja} accessibilityRole="alert">
            <Text style={styles.icono}>⏳</Text>
            <Text style={styles.titulo}>¿Sigues ahí?</Text>
            <Text style={styles.texto}>Por seguridad cerraremos tu sesión en</Text>
            <Text style={styles.cuenta}>{segundos ?? 0} s</Text>
            <Boton titulo="Sigo aquí" variante="exito" onPress={seguir} />
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  fondo: { flex: 1, backgroundColor: "rgba(0,0,0,0.5)", alignItems: "center", justifyContent: "center", padding: 24 },
  caja: { width: "100%", maxWidth: 340, backgroundColor: "#FFFFFF", borderRadius: 20, padding: 22, gap: 8, alignItems: "stretch" },
  icono: { fontSize: 40, textAlign: "center" },
  titulo: { fontSize: 22, fontWeight: "900", color: colores.texto, textAlign: "center" },
  texto: { fontSize: 15, color: colores.textoSuave, textAlign: "center" },
  cuenta: { fontSize: 40, fontWeight: "900", color: colores.botonNaranja, textAlign: "center", marginBottom: 6 },
});
