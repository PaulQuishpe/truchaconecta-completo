/**
 * AVISO DE ÉXITO arriba de la pantalla ("Venta publicada ✅") con el SIGUIENTE PASO como botón.
 * Sigue visible aunque se cambie de pantalla; se oculta solo a los 6 segundos.
 * Uso: const { mostrar } = useAvisador(); mostrar("Reserva hecha ✅", { accion: { titulo: "Ver", alTocar } })
 */
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { colores } from "../theme/colores";

type Accion = { titulo: string; alTocar: () => void };
type Mensaje = { texto: string; detalle?: string; accion?: Accion; id: number };
type Opciones = { detalle?: string; accion?: Accion };

const Contexto = createContext<{ mostrar: (texto: string, opciones?: Opciones) => void }>({ mostrar: () => {} });

export function useAvisador() {
  return useContext(Contexto);
}

export function ProveedorAvisos({ children }: { children: ReactNode }) {
  const [mensaje, setMensaje] = useState<Mensaje | null>(null);
  const contador = useRef(0);
  const insets = useSafeAreaInsets();

  const mostrar = useCallback((texto: string, opciones: Opciones = {}) => {
    contador.current += 1;
    setMensaje({ texto, ...opciones, id: contador.current });
  }, []);

  useEffect(() => {
    if (!mensaje) return;
    const t = setTimeout(() => setMensaje((m) => (m?.id === mensaje.id ? null : m)), 6000);
    return () => clearTimeout(t);
  }, [mensaje]);

  return (
    <Contexto.Provider value={{ mostrar }}>
      {children}
      {mensaje ? (
        <View style={[styles.capa, { top: insets.top + 8 }]} pointerEvents="box-none">
          <View style={styles.caja} accessibilityRole="alert" accessibilityLiveRegion="polite">
            <View style={styles.flex}>
              <Text style={styles.texto}>{mensaje.texto}</Text>
              {mensaje.detalle ? <Text style={styles.detalle}>{mensaje.detalle}</Text> : null}
            </View>
            {mensaje.accion ? (
              <Pressable
                style={styles.accion}
                accessibilityRole="button"
                onPress={() => {
                  mensaje.accion?.alTocar();
                  setMensaje(null);
                }}
              >
                <Text style={styles.accionTexto}>{mensaje.accion.titulo}</Text>
              </Pressable>
            ) : null}
            <Pressable onPress={() => setMensaje(null)} accessibilityRole="button" accessibilityLabel="Cerrar aviso" hitSlop={10}>
              <Text style={styles.cerrar}>✕</Text>
            </Pressable>
          </View>
        </View>
      ) : null}
    </Contexto.Provider>
  );
}

const styles = StyleSheet.create({
  capa: { position: "absolute", left: 12, right: 12, alignItems: "center", zIndex: 1000, elevation: 20 },
  caja: {
    width: "100%",
    maxWidth: 520,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: colores.exitoOscuro,
    borderRadius: 14,
    paddingVertical: 12,
    paddingHorizontal: 14,
    shadowColor: "#000",
    shadowOpacity: 0.25,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
  },
  flex: { flex: 1 },
  texto: { color: "#FFFFFF", fontSize: 15, fontWeight: "800" },
  detalle: { color: "#E6F4E7", fontSize: 13, marginTop: 2 },
  accion: { backgroundColor: "#FFFFFF", borderRadius: 10, paddingHorizontal: 12, paddingVertical: 8 },
  accionTexto: { color: colores.exitoOscuro, fontWeight: "900", fontSize: 14 },
  cerrar: { color: "#FFFFFF", fontSize: 16, fontWeight: "900", paddingHorizontal: 2 },
});
