/**
 * ADMINISTRADOR: detalle de una importación.
 * Ovas importadas → alevines obtenidos → puestos a la venta → reservados, mortalidad, costo vs. vendido,
 * documentos (foto del certificado o factura) y las ventas que salieron de ella.
 */
import { useRouter } from "expo-router";
import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";

import { haptico, servicioFotos } from "@/modules/perifericos/composicion";
import { Recuadro } from "@/shared/components/Aviso";
import { Ayuda } from "@/shared/components/Ayuda";
import { Barra } from "@/shared/components/Barra";
import { Boton } from "@/shared/components/Boton";
import { Dato, FilaDatos } from "@/shared/components/Dato";
import { Cargando, ErrorConReintento } from "@/shared/components/Estados";
import { Etiqueta } from "@/shared/components/Etiqueta";
import { Pantalla } from "@/shared/components/Pantalla";
import { Tarjeta } from "@/shared/components/Tarjeta";
import { mensajeDeError } from "@/shared/errores";
import { dinero, fechaCorta, miles, precio } from "@/shared/formatos";
import { useCarga } from "@/shared/hooks/useCarga";
import { colores } from "@/shared/theme/colores";

import { adjuntarDocumento, obtenerImportacion } from "../../composicion";

function Paso({ etiqueta, valor, total, color, ayuda }: { etiqueta: string; valor: number | null; total: number; color: string; ayuda?: string }) {
  return (
    <View style={styles.paso}>
      <View style={styles.fila}>
        <View style={styles.etiquetaFila}>
          <Text style={styles.texto}>{etiqueta}</Text>
          {ayuda ? <Ayuda titulo={etiqueta} texto={ayuda} /> : null}
        </View>
        <Text style={styles.valor}>{valor === null ? "Por registrar" : miles(valor)}</Text>
      </View>
      <Barra tramos={[{ valor: valor ?? 0, color }]} total={total} alto={8} />
    </View>
  );
}

export function DetalleImportacionScreen({ id }: { id: string }) {
  const router = useRouter();
  const carga = useCarga(() => obtenerImportacion.ejecutar(id), [id]);
  const [subiendo, setSubiendo] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (carga.cargando) return <Cargando />;
  if (carga.error || !carga.datos) return <Pantalla><ErrorConReintento mensaje={carga.error ?? "No se encontró."} alReintentar={() => void carga.recargar()} /></Pantalla>;
  const { importacion: i, ventas } = carga.datos;

  async function adjuntar(origen: "camara" | "galeria") {
    setError(null);
    try {
      const foto = await servicioFotos.elegir(origen);
      if (!foto?.base64) return;
      setSubiendo(true);
      await adjuntarDocumento.ejecutar(i.id, `Documento ${i.documentos.length + 1}`, foto.base64);
      void haptico.exito();
      await carga.recargar();
    } catch (e) {
      setError(mensajeDeError(e));
    } finally {
      setSubiendo(false);
    }
  }

  return (
    <Pantalla
      refrescando={carga.refrescando}
      alRefrescar={() => void carga.recargar()}
      pie={
        <View style={styles.botones}>
          <View style={styles.flex}><Boton titulo="✏️ Editar / alevines" variante="secundario" onPress={() => router.push({ pathname: "/importaciones/editar/[id]", params: { id: i.id } })} /></View>
          <View style={styles.flex}><Boton
            titulo="🐟 Crear venta"
            variante="exito"
            deshabilitado={i.sinAsignar <= 0}
            motivo="Ya no quedan alevines: termina o baja una venta"
            onPress={() => router.push({ pathname: "/ventas/nueva", params: { importacion: i.id } })}
          /></View>
        </View>
      }
    >
      <Tarjeta>
        <Text style={styles.titulo} accessibilityRole="header">{i.pais} · {i.proveedor}</Text>
        <Text style={styles.sub}>{i.codigo} · llegó el {fechaCorta(i.fechaLlegada)}{i.certificado ? ` · certificado ${i.certificado}` : ""}</Text>
      </Tarjeta>
      <Tarjeta>
        <Paso etiqueta="Ovas importadas" valor={i.cantidadOvas} total={i.cantidadOvas} color={colores.pendiente} />
        <Paso etiqueta="Alevines obtenidos" valor={i.alevinesObtenidos} total={i.cantidadOvas} color={colores.primarioOscuro} ayuda="Cuántos alevines nacieron vivos de estas ovas. Se anota en «Editar / alevines»." />
        <Paso etiqueta="En ventas abiertas" valor={i.aLaVenta} total={i.cantidadOvas} color={colores.primario} ayuda="Alevines que están en ventas abiertas. Si terminas una venta, lo que nadie reservó vuelve a estar disponible." />
        <Paso etiqueta="Reservados" valor={i.reservados} total={i.cantidadOvas} color={colores.exito} />
        <View style={styles.etiquetaFila}>
          <Text style={styles.mortalidad}>
            {i.mortalidad === null ? "Anota los alevines obtenidos para calcular la mortalidad." : `Mortalidad: ${miles(i.mortalidad)} (${String(i.mortalidadPorcentaje).replace(".", ",")} %)`}
          </Text>
          <Ayuda titulo="Mortalidad" texto="Ovas que no llegaron a ser alevines: ovas importadas menos alevines obtenidos." />
        </View>
      </Tarjeta>
      <FilaDatos>
        <Dato etiqueta="Costo" valor={dinero(i.costo)} nota={`${precio(i.costo / i.cantidadOvas)} por ova`} />
        <Dato etiqueta="Vendido" valor={dinero(i.vendido)} nota={`Cobrado ${dinero(i.cobrado)}`} color={colores.primario} />
      </FilaDatos>

      <Tarjeta estilo={i.sinAsignar > 0 ? styles.libres : styles.sinLibres}>
        <Text style={[styles.libresNumero, i.sinAsignar <= 0 && styles.sinLibresTexto]}>{miles(i.sinAsignar)}</Text>
        <Text style={[styles.libresTexto, i.sinAsignar <= 0 && styles.sinLibresTexto]}>alevines disponibles para vender</Text>
      </Tarjeta>
      <Text style={styles.subtitulo}>Ventas de esta importación</Text>
      {ventas.length === 0 ? <Recuadro icono="🐟">Aún no publicas la venta de esta importación. Usa «Crear venta».</Recuadro> : null}
      {ventas.map((v) => (
        <Tarjeta key={v.id} onPress={() => router.push({ pathname: "/ventas/[id]", params: { id: v.id } })} estilo={styles.venta}>
          <View style={styles.flex}>
            <Text style={styles.ventaTitulo}>{v.codigo} · {v.talla}</Text>
            <Text style={styles.sub}>{v.estado === "abierta"
                ? `${miles(v.cantidadTotal)} en venta · ${miles(v.reservado)} reservados · entrega ${fechaCorta(v.fechaEntrega)}`
                : `${miles(v.reservado)} reservados · el resto volvió a la importación · entrega ${fechaCorta(v.fechaEntrega)}`}</Text>
          </View>
          <Etiqueta texto={v.estado === "abierta" ? "Abierta" : "Terminada"} tono={v.estado === "abierta" ? "verde" : "gris"} />
        </Tarjeta>
      ))}

      <Text style={styles.subtitulo}>Documentos</Text>
      {i.documentos.map((d) => (
        <Tarjeta key={d.id} estilo={styles.venta}>
          <Text style={styles.icono}>📄</Text>
          <Text style={[styles.flex, styles.texto]}>{d.nombre}</Text>
          <Text style={styles.sub}>{Math.max(1, Math.round(d.tamano / 1024))} KB</Text>
        </Tarjeta>
      ))}
      <View style={styles.botones}>
        <View style={styles.flex}><Boton titulo="Fotografiar documento" variante="secundario" onPress={() => void adjuntar("camara")} cargando={subiendo} /></View>
        <View style={styles.flex}><Boton titulo="De la galería" variante="secundario" onPress={() => void adjuntar("galeria")} cargando={subiendo} /></View>
      </View>
      <Text style={styles.sub}>Los PDF también se pueden subir desde /api/docs/ o el panel /admin/.</Text>
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </Pantalla>
  );
}

const styles = StyleSheet.create({
  fila: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 8 },
  flex: { flex: 1 },
  botones: { flexDirection: "row", gap: 10 },
  titulo: { fontSize: 19, fontWeight: "900", color: colores.texto },
  subtitulo: { fontSize: 15, fontWeight: "900", color: colores.texto },
  sub: { fontSize: 13, color: colores.textoSuave },
  texto: { fontSize: 14, color: colores.texto },
  valor: { fontSize: 14, fontWeight: "900", color: colores.texto },
  paso: { gap: 3, marginBottom: 4 },
  mortalidad: { flexShrink: 1, fontSize: 14, fontWeight: "800", color: colores.avisoTexto },
  etiquetaFila: { flexDirection: "row", alignItems: "center", gap: 6, flexShrink: 1 },
  libres: { alignItems: "center", backgroundColor: "#E6F4E7", borderWidth: 1.5, borderColor: "#9CCC9F" },
  sinLibres: { alignItems: "center", backgroundColor: colores.botonApagadoFondo },
  libresNumero: { fontSize: 30, fontWeight: "900", color: colores.exitoOscuro },
  libresTexto: { fontSize: 14, fontWeight: "800", color: colores.exitoOscuro },
  sinLibresTexto: { color: colores.textoSuave },
  venta: { flexDirection: "row", alignItems: "center", gap: 10 },
  ventaTitulo: { fontSize: 15, fontWeight: "900", color: colores.texto },
  icono: { fontSize: 22 },
  error: { color: colores.error, fontSize: 14 },
});
