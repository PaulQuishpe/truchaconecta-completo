/**
 * CAMPO DE FECHA con CALENDARIO (sin escribir "2027-02-01" a mano).
 * Hecho solo con React Native: funciona igual en el celular y en el computador, sin instalar nada.
 * Guarda la fecha como texto AAAA-MM-DD (lo que espera el servidor).
 */
import { useState } from "react";
import { Modal, Pressable, StyleSheet, Text, View } from "react-native";

import { colores } from "../theme/colores";
import { fechaCorta } from "../formatos";

const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
const DIAS = ["L", "M", "M", "J", "V", "S", "D"];

const dos = (n: number) => String(n).padStart(2, "0");
export const aISO = (a: number, m: number, d: number) => `${a}-${dos(m + 1)}-${dos(d)}`;

/** Celdas del mes (semana empieza el lunes); null = espacio vacío. */
export function celdasDelMes(anio: number, mes: number): (number | null)[] {
  const primero = (new Date(anio, mes, 1).getDay() + 6) % 7;
  const dias = new Date(anio, mes + 1, 0).getDate();
  return [...Array<null>(primero).fill(null), ...Array.from({ length: dias }, (_, i) => i + 1)];
}

type Props = {
  etiqueta: string;
  valor: string;
  onChange: (iso: string) => void;
  error?: string;
  /** No deja elegir días antes de esta fecha (AAAA-MM-DD). */
  minimo?: string;
  ayuda?: string;
};

export function CampoFecha({ etiqueta, valor, onChange, error, minimo, ayuda }: Props) {
  const base = /^\d{4}-\d{2}-\d{2}$/.test(valor) ? new Date(`${valor}T12:00:00`) : new Date();
  const [abierto, setAbierto] = useState(false);
  const [anio, setAnio] = useState(base.getFullYear());
  const [mes, setMes] = useState(base.getMonth());

  const abrir = () => {
    setAnio(base.getFullYear());
    setMes(base.getMonth());
    setAbierto(true);
  };
  const mover = (delta: number) => {
    const f = new Date(anio, mes + delta, 1);
    setAnio(f.getFullYear());
    setMes(f.getMonth());
  };

  return (
    <View style={styles.bloque}>
      <Text style={styles.etiqueta}>{etiqueta}</Text>
      <Pressable
        onPress={abrir}
        accessibilityRole="button"
        accessibilityLabel={`${etiqueta}: ${valor ? fechaCorta(valor) : "sin elegir"}. Abrir calendario`}
        style={[styles.campo, error && styles.campoError]}
      >
        <Text style={[styles.valor, !valor && styles.vacio]}>{valor ? fechaCorta(valor) : "Toca para elegir la fecha"}</Text>
        <Text style={styles.icono}>📅</Text>
      </Pressable>
      {error ? <Text style={styles.error}>{error}</Text> : ayuda ? <Text style={styles.ayuda}>{ayuda}</Text> : null}

      <Modal visible={abierto} transparent animationType="fade" onRequestClose={() => setAbierto(false)}>
        <Pressable style={styles.fondo} onPress={() => setAbierto(false)} accessibilityLabel="Cerrar calendario">
          <Pressable style={styles.calendario} onPress={() => {}}>
            <View style={styles.cabecera}>
              <Pressable onPress={() => mover(-1)} style={styles.flecha} accessibilityRole="button" accessibilityLabel="Mes anterior"><Text style={styles.flechaTexto}>‹</Text></Pressable>
              <Text style={styles.mes}>{MESES[mes]} {anio}</Text>
              <Pressable onPress={() => mover(1)} style={styles.flecha} accessibilityRole="button" accessibilityLabel="Mes siguiente"><Text style={styles.flechaTexto}>›</Text></Pressable>
            </View>
            <View style={styles.semana}>{DIAS.map((d, i) => <Text key={i} style={styles.diaSemana}>{d}</Text>)}</View>
            <View style={styles.rejilla}>
              {celdasDelMes(anio, mes).map((d, i) => {
                if (d === null) return <View key={i} style={styles.celda} />;
                const iso = aISO(anio, mes, d);
                const elegido = iso === valor;
                const bloqueado = !!minimo && iso < minimo;
                return (
                  <Pressable
                    key={i}
                    disabled={bloqueado}
                    onPress={() => {
                      onChange(iso);
                      setAbierto(false);
                    }}
                    accessibilityRole="button"
                    accessibilityLabel={fechaCorta(iso)}
                    style={[styles.celda, elegido && styles.elegido]}
                  >
                    <Text style={[styles.numero, elegido && styles.numeroElegido, bloqueado && styles.numeroBloqueado]}>{d}</Text>
                  </Pressable>
                );
              })}
            </View>
            <Pressable onPress={() => setAbierto(false)} style={styles.cancelar} accessibilityRole="button"><Text style={styles.cancelarTexto}>Cancelar</Text></Pressable>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  bloque: { gap: 6 },
  etiqueta: { fontSize: 14, fontWeight: "600", color: colores.texto },
  campo: { height: 50, flexDirection: "row", alignItems: "center", justifyContent: "space-between", borderWidth: 1.5, borderColor: colores.borde, borderRadius: 12, paddingHorizontal: 14, backgroundColor: colores.superficie },
  campoError: { borderColor: colores.error },
  valor: { fontSize: 16, color: colores.texto, fontWeight: "700" },
  vacio: { color: colores.textoSuave, fontWeight: "400" },
  icono: { fontSize: 20 },
  error: { fontSize: 13, color: colores.error },
  ayuda: { fontSize: 13, color: colores.textoSuave },
  fondo: { flex: 1, backgroundColor: "rgba(0,0,0,0.45)", alignItems: "center", justifyContent: "center", padding: 20 },
  calendario: { width: "100%", maxWidth: 360, backgroundColor: "#FFFFFF", borderRadius: 18, padding: 16, gap: 8 },
  cabecera: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  flecha: { width: 44, height: 44, borderRadius: 22, backgroundColor: colores.botonCelesteFondo, alignItems: "center", justifyContent: "center" },
  flechaTexto: { fontSize: 26, color: colores.botonCelesteTexto, fontWeight: "900", marginTop: -2 },
  mes: { fontSize: 17, fontWeight: "900", color: colores.texto, textTransform: "capitalize" },
  semana: { flexDirection: "row" },
  diaSemana: { width: `${100 / 7}%`, textAlign: "center", fontSize: 12, fontWeight: "800", color: colores.textoSuave },
  rejilla: { flexDirection: "row", flexWrap: "wrap" },
  celda: { width: `${100 / 7}%`, aspectRatio: 1, alignItems: "center", justifyContent: "center", borderRadius: 22 },
  elegido: { backgroundColor: colores.botonAzul },
  numero: { fontSize: 15, color: colores.texto, fontWeight: "600" },
  numeroElegido: { color: "#FFFFFF", fontWeight: "900" },
  numeroBloqueado: { color: "#C3CDD1" },
  cancelar: { alignSelf: "center", padding: 10 },
  cancelarTexto: { color: colores.primario, fontWeight: "800", fontSize: 15 },
});
