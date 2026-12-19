/** CRIADERO: 1. reservar alevines de una venta (respeta el mínimo y lo disponible). */
import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { Image, Pressable, StyleSheet, Text, TextInput, View } from "react-native";

import { haptico } from "@/modules/perifericos/composicion";
import { obtenerVenta } from "@/modules/ventas/composicion";
import { ilustracionDeVenta } from "@/modules/ventas/domain/rules/ilustracion";
import { useAvisador } from "@/shared/components/Avisador";
import { Boton } from "@/shared/components/Boton";
import { Cargando, ErrorConReintento, Vacio } from "@/shared/components/Estados";
import { Pantalla } from "@/shared/components/Pantalla";
import { Tarjeta } from "@/shared/components/Tarjeta";
import { mensajeDeError } from "@/shared/errores";
import { dinero, fechaCorta, leerEntero, miles, precio } from "@/shared/formatos";
import { useCarga } from "@/shared/hooks/useCarga";
import { colores } from "@/shared/theme/colores";
import { imagenes } from "@/shared/theme/imagenes";

import { reservar } from "../../composicion";
import { cantidadesRapidas } from "../../domain/rules/reglasReserva";

function Paso({ n, titulo, detalle }: { n: number; titulo: string; detalle: string }) {
  return (
    <View style={styles.paso}>
      <View style={styles.pasoNumero}><Text style={styles.pasoNumeroTexto}>{n}</Text></View>
      <View style={styles.flex}>
        <Text style={styles.pasoTitulo}>{titulo}</Text>
        <Text style={styles.sub}>{detalle}</Text>
      </View>
    </View>
  );
}

export function ReservarScreen({ ventaId }: { ventaId: string }) {
  const router = useRouter();
  const { mostrar } = useAvisador();
  const carga = useCarga(() => obtenerVenta.ejecutar(ventaId), [ventaId]);
  const [cantidad, setCantidad] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);
  const v = carga.datos;

  useEffect(() => {
    if (v && !cantidad) setCantidad(String(Math.min(Math.max(v.cantidadMinima, 10000), v.disponible)));
  }, [v, cantidad]);

  if (carga.cargando) return <Cargando />;
  if (carga.error) return <Pantalla><ErrorConReintento mensaje={carga.error} alReintentar={() => void carga.recargar()} /></Pantalla>;
  if (!v) return <Pantalla><Vacio texto="Estos alevines ya no están disponibles." /></Pantalla>;

  const paso = v.cantidadMinima >= 1000 ? 1000 : v.cantidadMinima;
  const n = leerEntero(cantidad);
  const total = n > 0 ? n * v.precioUnitario : 0;
  const mover = (delta: number) => {
    const actual = Number.isNaN(n) ? v.cantidadMinima : n;
    setCantidad(String(Math.max(v.cantidadMinima, Math.min(v.disponible, actual + delta))));
    setError(null);
    void haptico.toque();
  };

  async function guardar() {
    setGuardando(true);
    setError(null);
    try {
      const r = await reservar.ejecutar(v!.id, cantidad, v!.cantidadMinima, v!.disponible);
      if (!r.ok) {
        setError(r.errores.cantidad ?? "Revisa la cantidad.");
        void haptico.error();
        return;
      }
      void haptico.exito();
      mostrar(`Reserva hecha ✅ ${miles(r.reserva.cantidad)} alevines`, {
        detalle: `Te avisaremos el ${fechaCorta(r.reserva.fechaConfirmacion)} para confirmar lugar y pago.`,
        accion: { titulo: "Mis reservas", alTocar: () => router.navigate("/reservas") },
      });
      router.replace({ pathname: "/reservas/[id]", params: { id: r.reserva.id } });
    } catch (e) {
      setError(mensajeDeError(e));
      void haptico.error();
    } finally {
      setGuardando(false);
    }
  }

  return (
    <Pantalla
      pie={
        <Boton
          titulo={n > 0 ? `Reservar ${miles(n)} alevines · ${dinero(total)}` : "Reservar"}
          variante="exito"
          onPress={() => void guardar()}
          cargando={guardando}
          deshabilitado={!(n > 0)}
          motivo="Elige cuántos alevines quieres"
        />
      }
    >
      <Tarjeta estilo={styles.resumen}>
        <Image source={v.foto ? { uri: v.foto } : imagenes[ilustracionDeVenta(v.producto, v.talla)]} style={styles.miniatura} />
        <View style={styles.flex}>
          <Text style={styles.titulo}>{v.producto} {v.talla}</Text>
          <Text style={styles.sub}>{v.codigo} · {precio(v.precioUnitario)} c/u · entrega tentativa {fechaCorta(v.fechaEntrega)}</Text>
        </View>
      </Tarjeta>

      <Text style={styles.etiqueta}>¿Cuántos alevines?</Text>
      <View style={styles.rapidas}>
        {cantidadesRapidas(v.cantidadMinima, v.disponible).map((c) => (
          <Pressable
            key={c}
            onPress={() => { setCantidad(String(c)); setError(null); void haptico.toque(); }}
            style={[styles.rapida, n === c && styles.rapidaActiva]}
            accessibilityRole="button"
            accessibilityState={{ selected: n === c }}
          >
            <Text style={[styles.rapidaTexto, n === c && styles.rapidaTextoActivo]}>{c === v.disponible ? `Todo (${miles(c)})` : miles(c)}</Text>
          </Pressable>
        ))}
      </View>
      <View style={styles.contador}>
        <Pressable style={styles.menos} onPress={() => mover(-paso)} accessibilityRole="button" accessibilityLabel={`Quitar ${miles(paso)}`}>
          <Text style={styles.signoMenos}>−</Text>
        </Pressable>
        <View style={styles.numeroCaja}>
          <TextInput
            style={[styles.numero, error && styles.numeroError]}
            value={cantidad}
            onChangeText={(t) => { setCantidad(t.replace(/\D/g, "")); setError(null); }}
            keyboardType="number-pad"
            accessibilityLabel="Cantidad de alevines"
          />
        </View>
        <Pressable style={styles.mas} onPress={() => mover(paso)} accessibilityRole="button" accessibilityLabel={`Agregar ${miles(paso)}`}>
          <Text style={styles.signoMas}>+</Text>
        </Pressable>
      </View>
      <Text style={error ? styles.error : styles.sub}>{error ?? `Mínimo ${miles(v.cantidadMinima)} · quedan ${miles(v.disponible)} disponibles`}</Text>

      <Tarjeta estilo={styles.totalCaja}>
        <Text style={styles.totalEtiqueta}>Total estimado</Text>
        <Text style={styles.total}>{dinero(total)}</Text>
      </Tarjeta>

      <Tarjeta>
        <Text style={styles.etiqueta}>¿Qué pasa después?</Text>
        <Paso n={1} titulo="Apartamos tus alevines" detalle="Se descuentan del stock al instante" />
        <Paso n={2} titulo="Te avisamos 15 días antes" detalle={`Desde el ${fechaCorta(v.fechaConfirmacion)}, notificación en tu celular`} />
        <Paso n={3} titulo="Confirmas fecha, lugar y pago" detalle="Quien confirma primero recibe primero" />
      </Tarjeta>
      <Text style={[styles.sub, styles.centro]}>Hoy no pagas nada. Puedes cambiar la cantidad o cancelar hasta que confirmes.</Text>
    </Pantalla>
  );
}

const styles = StyleSheet.create({
  resumen: { flexDirection: "row", alignItems: "center", gap: 12 },
  miniatura: { width: 64, height: 64, borderRadius: 12, backgroundColor: "#D6E9EC" },
  flex: { flex: 1 },
  titulo: { fontSize: 16, fontWeight: "900", color: colores.texto },
  sub: { fontSize: 13, color: colores.textoSuave },
  etiqueta: { fontSize: 15, fontWeight: "900", color: colores.texto },
  contador: { flexDirection: "row", gap: 10, alignItems: "center" },
  menos: { width: 56, height: 56, borderRadius: 14, borderWidth: 1.5, borderColor: colores.borde, backgroundColor: colores.superficie, alignItems: "center", justifyContent: "center" },
  rapidas: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  rapida: { flexGrow: 1, minWidth: 70, paddingVertical: 10, paddingHorizontal: 10, borderRadius: 12, backgroundColor: colores.botonCelesteFondo, borderWidth: 1.5, borderColor: colores.botonCelesteBorde, alignItems: "center" },
  rapidaActiva: { backgroundColor: colores.botonAzul, borderColor: colores.botonAzul },
  rapidaTexto: { fontSize: 15, fontWeight: "800", color: colores.botonCelesteTexto },
  rapidaTextoActivo: { color: "#FFFFFF" },
  mas: { width: 56, height: 56, borderRadius: 14, backgroundColor: colores.primario, alignItems: "center", justifyContent: "center" },
  signoMenos: { fontSize: 28, color: colores.primario, fontWeight: "700" },
  signoMas: { fontSize: 28, color: "#FFFFFF", fontWeight: "700" },
  numeroCaja: { flex: 1, minWidth: 0 },
  numero: { width: "100%", height: 56, borderRadius: 14, borderWidth: 1.5, borderColor: colores.borde, backgroundColor: colores.superficie, textAlign: "center", fontSize: 24, fontWeight: "900", color: colores.texto },
  numeroError: { borderColor: colores.error },
  error: { fontSize: 13, color: colores.error },
  totalCaja: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  totalEtiqueta: { fontSize: 15, fontWeight: "700", color: colores.texto },
  total: { fontSize: 26, fontWeight: "900", color: colores.primario },
  paso: { flexDirection: "row", gap: 12, alignItems: "flex-start", marginTop: 6 },
  pasoNumero: { width: 28, height: 28, borderRadius: 14, backgroundColor: colores.primario, alignItems: "center", justifyContent: "center" },
  pasoNumeroTexto: { color: "#FFFFFF", fontWeight: "900" },
  pasoTitulo: { fontSize: 15, fontWeight: "800", color: colores.texto },
  centro: { textAlign: "center" },
});
