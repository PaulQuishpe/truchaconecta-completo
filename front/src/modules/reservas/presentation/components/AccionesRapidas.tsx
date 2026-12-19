/**
 * ADMINISTRADOR: acciones de UN TOQUE sobre una reserva, sin abrirla.
 *   ✅ Entregada (si está confirmada o en camino) · 💵 Pagó todo (si debe algo) · 📞 Llamar
 * Cada acción pide confirmación antes de cambiar nada.
 */
import { useState } from "react";
import { Linking, Platform, StyleSheet, View } from "react-native";

import { haptico } from "@/modules/perifericos/composicion";
import { useAvisador } from "@/shared/components/Avisador";
import { Boton } from "@/shared/components/Boton";
import { avisar, confirmar } from "@/shared/dialogo";
import { mensajeDeError } from "@/shared/errores";
import { dinero, miles } from "@/shared/formatos";

import { cambiarEstado, registrarPago } from "../../composicion";
import type { Reserva } from "../../domain/entities/Reserva";

export function AccionesRapidas({ reserva: r, alCambiar }: { reserva: Reserva; alCambiar: () => void }) {
  const { mostrar } = useAvisador();
  const [ocupado, setOcupado] = useState<string | null>(null);
  const nombre = r.negocio || r.usuarioNombre;
  const puedeEntregar = r.estado === "confirmada" || r.estado === "en_camino";
  const debe = r.estado !== "pendiente" && r.estado !== "cancelada" && r.saldo > 0;

  async function hacer(clave: string, pregunta: [string, string], accion: () => Promise<unknown>, exito: string) {
    if (!(await confirmar(pregunta[0], pregunta[1], { si: "Sí" }))) return;
    setOcupado(clave);
    try {
      await accion();
      void haptico.exito();
      mostrar(exito);
      alCambiar();
    } catch (e) {
      avisar("No se pudo guardar", mensajeDeError(e));
    } finally {
      setOcupado(null);
    }
  }

  const entregar = () =>
    hacer("entregar", ["¿Marcar como entregada?", `${miles(r.cantidad)} alevines a ${nombre}. Se le avisará.`], () => cambiarEstado.ejecutar(r.id, "entregada"), `Entregada a ${nombre} ✅`);

  const cobrar = () =>
    hacer(
      "cobrar",
      ["¿Registrar el pago completo?", `${nombre} pagó el saldo de ${dinero(r.saldo)}.`],
      async () => {
        const res = await registrarPago.ejecutar(r, r.saldo);
        if (!res.ok) throw new Error(res.errores.monto);
      },
      `Pago de ${dinero(r.saldo)} registrado ✅`,
    );

  const llamar = () => {
    if (!r.telefono) return;
    if (Platform.OS === "web") avisar(`Teléfono de ${nombre}`, r.telefono);
    else void Linking.openURL(`tel:${r.telefono}`);
  };

  if (!puedeEntregar && !debe && !r.telefono) return null;
  return (
    <View style={styles.fila}>
      {puedeEntregar ? <View style={styles.flex}><Boton compacto titulo="✅ Entregada" variante="exito" onPress={() => void entregar()} cargando={ocupado === "entregar"} /></View> : null}
      {debe ? <View style={styles.flex}><Boton compacto titulo="💵 Pagó todo" variante="primario" onPress={() => void cobrar()} cargando={ocupado === "cobrar"} /></View> : null}
      {r.telefono ? <View style={styles.flex}><Boton compacto titulo="📞 Llamar" variante="secundario" onPress={llamar} /></View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  fila: { flexDirection: "row", gap: 8, marginTop: 6 },
  flex: { flex: 1 },
});
