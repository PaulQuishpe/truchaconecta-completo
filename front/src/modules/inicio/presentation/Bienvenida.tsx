/**
 * BIENVENIDA: la primera vez que alguien entra, 3 pantallas cortas explican cómo funciona la app
 * según su rol. Se recuerda en el dispositivo (no vuelve a salir) y se puede ver otra vez desde Perfil.
 */
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { Modal, StyleSheet, Text, View } from "react-native";

import { useAuth } from "@/modules/auth/presentation/AuthContext";
import { Boton } from "@/shared/components/Boton";
import { preferencias } from "@/shared/preferencias";
import { colores } from "@/shared/theme/colores";

type Diapositiva = { icono: string; titulo: string; texto: string };

export const GUIA: Record<"criadero" | "admin", Diapositiva[]> = {
  criadero: [
    { icono: "🔔", titulo: "Te avisamos cuando hay alevines", texto: "Cada vez que llegan alevines nuevos te llega un aviso. Los ves en la pestaña «Alevines»." },
    { icono: "🐟", titulo: "Reservas en un toque", texto: "Toca «Reservar» y elige cuántos alevines quieres. Hoy no pagas nada. En «Reservas» puedes cambiar la cantidad o cancelar." },
    { icono: "📅", titulo: "Confirmas 15 días antes", texto: "Te avisamos para que elijas dónde recibes y cómo pagas. Quien confirma primero, recibe primero." },
  ],
  admin: [
    { icono: "📦", titulo: "1. Registra la importación", texto: "Anota las ovas que llegaron. Al guardar, la app te ofrece publicar su venta de alevines." },
    { icono: "🐟", titulo: "2. Publica la venta", texto: "En 4 pasos: qué vendes, precio, entrega y revisar. A todos los criaderos les llega el aviso." },
    { icono: "🏠", titulo: "3. Revisa tus pendientes", texto: "En «Inicio» ves entregas de la semana, reservas sin confirmar y cobros. Cada fila tiene sus botones." },
  ],
};

const Contexto = createContext<{ mostrarGuia: () => void }>({ mostrarGuia: () => {} });
export const useBienvenida = () => useContext(Contexto);

export function ProveedorBienvenida({ children }: { children: ReactNode }) {
  const { perfil, esAdmin } = useAuth();
  const rol = esAdmin ? "admin" : "criadero";
  const clave = `bienvenida-vista-${rol}`;
  const [visible, setVisible] = useState(false);
  const [paso, setPaso] = useState(0);

  useEffect(() => {
    if (!perfil) return;
    void preferencias.leer(clave).then((vista) => {
      if (!vista) {
        setPaso(0);
        setVisible(true);
      }
    });
  }, [perfil, clave]);

  const mostrarGuia = useCallback(() => {
    setPaso(0);
    setVisible(true);
  }, []);

  const cerrar = () => {
    setVisible(false);
    void preferencias.guardar(clave, "si");
  };

  const diapositivas = GUIA[rol];
  const d = diapositivas[paso];
  const ultimo = paso === diapositivas.length - 1;

  return (
    <Contexto.Provider value={{ mostrarGuia }}>
      {children}
      <Modal visible={visible} transparent animationType="fade" onRequestClose={cerrar}>
        <View style={styles.fondo}>
          <View style={styles.caja}>
            <Text style={styles.icono}>{d.icono}</Text>
            <Text style={styles.titulo}>{d.titulo}</Text>
            <Text style={styles.texto}>{d.texto}</Text>
            <View style={styles.puntos}>
              {diapositivas.map((_, i) => <View key={i} style={[styles.punto, i === paso && styles.puntoActivo]} />)}
            </View>
            <Boton titulo={ultimo ? "¡Empezar!" : "Siguiente ›"} variante={ultimo ? "exito" : "primario"} onPress={() => (ultimo ? cerrar() : setPaso((p) => p + 1))} />
            {!ultimo ? <Boton titulo="Saltar" variante="secundario" compacto onPress={cerrar} /> : null}
          </View>
        </View>
      </Modal>
    </Contexto.Provider>
  );
}

const styles = StyleSheet.create({
  fondo: { flex: 1, backgroundColor: "rgba(4, 40, 50, 0.6)", alignItems: "center", justifyContent: "center", padding: 24 },
  caja: { width: "100%", maxWidth: 380, backgroundColor: "#FFFFFF", borderRadius: 22, padding: 24, gap: 12 },
  icono: { fontSize: 56, textAlign: "center" },
  titulo: { fontSize: 22, fontWeight: "900", color: colores.texto, textAlign: "center" },
  texto: { fontSize: 16, color: colores.textoSuave, textAlign: "center", lineHeight: 23 },
  puntos: { flexDirection: "row", justifyContent: "center", gap: 8, marginVertical: 4 },
  punto: { width: 9, height: 9, borderRadius: 5, backgroundColor: colores.botonApagadoFondo },
  puntoActivo: { backgroundColor: colores.botonAzul, width: 22 },
});
