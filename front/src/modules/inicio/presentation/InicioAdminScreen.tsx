/**
 * ADMINISTRADOR · INICIO «Pendientes»: al entrar ve lo que tiene que hacer hoy, con acciones directas.
 *  🔔 Reservas sin confirmar · 🚚 Entregas de esta semana · 💵 Cobros pendientes · 📦 Importaciones sin alevines
 */
import { useRouter } from "expo-router";
import type { ReactNode } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { useAuth } from "@/modules/auth/presentation/AuthContext";
import { obtenerImportaciones } from "@/modules/importaciones/composicion";
import { obtenerReservas } from "@/modules/reservas/composicion";
import type { Reserva } from "@/modules/reservas/domain/entities/Reserva";
import { calcularPendientes, fechaDeEntrega } from "@/modules/reservas/domain/rules/pendientes";
import { AccionesRapidas } from "@/modules/reservas/presentation/components/AccionesRapidas";
import { Boton } from "@/shared/components/Boton";
import { Cargando, ErrorConReintento } from "@/shared/components/Estados";
import { Pantalla } from "@/shared/components/Pantalla";
import { Tarjeta } from "@/shared/components/Tarjeta";
import { dinero, diasHasta, fechaCorta, miles } from "@/shared/formatos";
import { useCarga } from "@/shared/hooks/useCarga";
import { colores } from "@/shared/theme/colores";

const MAXIMO = 5;

function Seccion({ icono, titulo, cantidad, nota, children }: { icono: string; titulo: string; cantidad: number; nota?: string; children: ReactNode }) {
  return (
    <View style={styles.seccion}>
      <View style={styles.seccionCabecera}>
        <Text style={styles.seccionTitulo}>{icono} {titulo}</Text>
        <View style={[styles.contador, cantidad === 0 && styles.contadorCero]}><Text style={styles.contadorTexto}>{cantidad}</Text></View>
      </View>
      {nota ? <Text style={styles.sub}>{nota}</Text> : null}
      {children}
    </View>
  );
}

function FilaReserva({ r, detalle, alCambiar, acciones = true }: { r: Reserva; detalle: string; alCambiar: () => void; acciones?: boolean }) {
  const router = useRouter();
  return (
    <Tarjeta>
      <Pressable onPress={() => router.push({ pathname: "/reservas/[id]", params: { id: r.id } })} accessibilityRole="button" accessibilityLabel={`Abrir reserva de ${r.negocio || r.usuarioNombre}`}>
        <View style={styles.fila}>
          <Text style={styles.nombre} numberOfLines={1}>{r.negocio || r.usuarioNombre}</Text>
          <Text style={styles.ver}>Abrir ›</Text>
        </View>
        <Text style={styles.sub}>{miles(r.cantidad)} alevines · {r.loteCodigo} · {detalle}</Text>
      </Pressable>
      {acciones ? <AccionesRapidas reserva={r} alCambiar={alCambiar} /> : null}
    </Tarjeta>
  );
}

export function InicioAdminScreen() {
  const router = useRouter();
  const { perfil } = useAuth();
  const carga = useCarga(async () => {
    const [reservas, importaciones] = await Promise.all([obtenerReservas.ejecutar(), obtenerImportaciones.ejecutar()]);
    return { pendientes: calcularPendientes(reservas), sinAlevines: importaciones.filter((i) => i.alevinesObtenidos === null) };
  });
  // useCarga recarga sola al volver a esta pestaña (por ejemplo, después de entregar).
  const recargar = () => void carga.recargar();

  const p = carga.datos?.pendientes;
  const sinAlevines = carga.datos?.sinAlevines ?? [];
  const total = p ? p.sinConfirmar.length + p.entregas.length + p.porCobrar.length + sinAlevines.length : 0;

  return (
    <Pantalla refrescando={carga.refrescando} alRefrescar={recargar}>
      <View>
        <Text style={styles.hola}>Hola, {perfil?.nombre.split(" ")[0]} 👋</Text>
        <Text style={styles.titulo} accessibilityRole="header">Tus pendientes</Text>
      </View>
      <View style={styles.fila}>
        <View style={styles.flex}><Boton titulo="📦 Nueva importación" variante="primario" onPress={() => router.push("/importaciones/nueva")} /></View>
        <View style={styles.flex}><Boton titulo="🐟 Publicar venta" variante="exito" onPress={() => router.push("/ventas/nueva")} /></View>
      </View>

      {carga.cargando ? (
        <Cargando />
      ) : carga.error ? (
        <ErrorConReintento mensaje={carga.error} alReintentar={recargar} />
      ) : p && total === 0 ? (
        <Tarjeta estilo={styles.alDia}>
          <Text style={styles.alDiaIcono}>✅</Text>
          <Text style={styles.alDiaTexto}>Todo al día. No tienes nada pendiente.</Text>
        </Tarjeta>
      ) : p ? (
        <>
          <Seccion icono="🚚" titulo="Entregas de esta semana" cantidad={p.entregas.length} nota={p.entregas.length ? "Márcalas como entregadas cuando las despaches." : undefined}>
            {p.entregas.slice(0, MAXIMO).map((r) => {
              const dias = diasHasta(fechaDeEntrega(r));
              return <FilaReserva key={r.id} r={r} alCambiar={recargar} detalle={dias < 0 ? `atrasada (${fechaCorta(fechaDeEntrega(r))})` : dias === 0 ? "¡hoy!" : `el ${fechaCorta(fechaDeEntrega(r))}`} />;
            })}
          </Seccion>

          <Seccion icono="🔔" titulo="Reservas sin confirmar" cantidad={p.sinConfirmar.length} nota={p.sinConfirmar.length ? "El criadero aún no elige fecha, lugar y pago. La app le recuerda 15 días antes." : undefined}>
            {p.sinConfirmar.slice(0, MAXIMO).map((r) => (
              <FilaReserva key={r.id} r={r} alCambiar={recargar} detalle={diasHasta(r.fechaConfirmacion) <= 0 ? "ya debería confirmar" : `confirma desde el ${fechaCorta(r.fechaConfirmacion)}`} />
            ))}
          </Seccion>

          <Seccion icono="💵" titulo="Cobros pendientes" cantidad={p.porCobrar.length} nota={p.porCobrar.length ? `Te deben ${dinero(p.totalPorCobrar)} en total.` : undefined}>
            {p.porCobrar.slice(0, MAXIMO).map((r) => (
              <FilaReserva key={r.id} r={r} alCambiar={recargar} detalle={`debe ${dinero(r.saldo)}`} />
            ))}
          </Seccion>

          {sinAlevines.length ? (
            <Seccion icono="📦" titulo="Importaciones sin alevines anotados" cantidad={sinAlevines.length} nota="Cuando eclosionen, anota cuántos alevines salieron para calcular la mortalidad.">
              {sinAlevines.slice(0, MAXIMO).map((i) => (
                <Tarjeta key={i.id} onPress={() => router.push({ pathname: "/importaciones/editar/[id]", params: { id: i.id } })} etiqueta={`Anotar alevines de ${i.codigo}`}>
                  <View style={styles.fila}>
                    <Text style={styles.nombre}>{i.codigo} · {i.pais}</Text>
                    <Text style={styles.ver}>Anotar ›</Text>
                  </View>
                  <Text style={styles.sub}>{miles(i.cantidadOvas)} ovas · llegó el {fechaCorta(i.fechaLlegada)}</Text>
                </Tarjeta>
              ))}
            </Seccion>
          ) : null}
        </>
      ) : null}
    </Pantalla>
  );
}

const styles = StyleSheet.create({
  hola: { fontSize: 15, color: colores.textoSuave, paddingTop: 8 },
  titulo: { fontSize: 26, fontWeight: "900", color: colores.texto },
  fila: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10 },
  flex: { flex: 1 },
  seccion: { gap: 8, marginTop: 6 },
  seccionCabecera: { flexDirection: "row", alignItems: "center", gap: 8 },
  seccionTitulo: { flex: 1, fontSize: 18, fontWeight: "900", color: colores.texto },
  contador: { minWidth: 30, height: 30, borderRadius: 15, backgroundColor: colores.botonNaranja, alignItems: "center", justifyContent: "center", paddingHorizontal: 8 },
  contadorCero: { backgroundColor: colores.botonVerde },
  contadorTexto: { color: "#FFFFFF", fontWeight: "900" },
  nombre: { flex: 1, fontSize: 16, fontWeight: "900", color: colores.texto },
  ver: { fontSize: 14, fontWeight: "800", color: colores.primario },
  sub: { fontSize: 13, color: colores.textoSuave },
  alDia: { alignItems: "center", gap: 6, paddingVertical: 24 },
  alDiaIcono: { fontSize: 40 },
  alDiaTexto: { fontSize: 16, fontWeight: "800", color: colores.exitoOscuro, textAlign: "center" },
});
