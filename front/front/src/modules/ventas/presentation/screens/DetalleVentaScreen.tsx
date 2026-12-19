/** CRIADERO: detalle de unos alevines disponibles y botón "Reservar". */
import { useRouter } from "expo-router";
import { Image, Pressable, StyleSheet, Text, View } from "react-native";

import { servicioCompartir } from "@/modules/perifericos/composicion";
import { mensajeDeVenta } from "@/modules/perifericos/domain/logica/formatoCompartir";
import { Recuadro } from "@/shared/components/Aviso";
import { Barra } from "@/shared/components/Barra";
import { Boton } from "@/shared/components/Boton";
import { Dato, FilaDatos } from "@/shared/components/Dato";
import { Cargando, ErrorConReintento, Vacio } from "@/shared/components/Estados";
import { Etiqueta } from "@/shared/components/Etiqueta";
import { Pantalla } from "@/shared/components/Pantalla";
import { fechaCorta, miles, precio } from "@/shared/formatos";
import { useCarga } from "@/shared/hooks/useCarga";
import { colores } from "@/shared/theme/colores";
import { imagenes } from "@/shared/theme/imagenes";

import { obtenerVenta } from "../../composicion";
import { ilustracionDeVenta } from "../../domain/rules/ilustracion";

export function DetalleVentaScreen({ id }: { id: string }) {
  const router = useRouter();
  const carga = useCarga(() => obtenerVenta.ejecutar(id), [id]);
  if (carga.cargando) return <Cargando />;
  if (carga.error) return <Pantalla><ErrorConReintento mensaje={carga.error} alReintentar={() => void carga.recargar()} /></Pantalla>;
  const v = carga.datos;
  if (!v) return <Pantalla><Vacio imagen={imagenes.alevines} texto="Estos alevines ya no están disponibles." /></Pantalla>;

  const puedeReservar = v.estado === "abierta" && v.disponible >= v.cantidadMinima;
  return (
    <Pantalla
      refrescando={carga.refrescando}
      alRefrescar={() => void carga.recargar()}
      pie={
        <Boton
          titulo="Reservar alevines (pagas después)"
          variante="exito"
          deshabilitado={!puedeReservar}
          motivo={v.estado !== "abierta" ? "Estos alevines ya no están disponibles." : "Ya no quedan alevines suficientes."}
          onPress={() => router.push({ pathname: "/reservas/nueva", params: { ventaId: v.id } })}
        />
      }
    >
      <Image source={v.foto ? { uri: v.foto } : imagenes[ilustracionDeVenta(v.producto, v.talla)]} style={styles.foto} resizeMode="cover" accessibilityLabel={`Foto de ${v.codigo}`} />
      <View style={styles.fila}>
        <Etiqueta texto={v.estado === "abierta" ? "Disponible para reservar" : "Ya no disponible"} tono={v.estado === "abierta" ? "verde" : "gris"} />
        <Text style={styles.codigo}>{v.codigo}</Text>
      </View>
      <Text style={styles.titulo} accessibilityRole="header">{v.producto} {v.talla}</Text>
      <Barra tramos={[{ valor: v.reservado, color: colores.primario }]} total={v.cantidadTotal} />
      <View style={styles.fila}>
        <Text style={styles.sub}>{miles(v.reservado)} reservados</Text>
        <Text style={styles.disponible}>{miles(v.disponible)} disponibles de {miles(v.cantidadTotal)}</Text>
      </View>
      <FilaDatos>
        <Dato etiqueta="Precio" valor={`${precio(v.precioUnitario)} c/u`} />
        <Dato etiqueta="Mínimo por reserva" valor={miles(v.cantidadMinima)} />
      </FilaDatos>
      <FilaDatos>
        <Dato etiqueta="Entrega tentativa" valor={fechaCorta(v.fechaEntrega)} />
        <Dato etiqueta="Confirmar desde" valor={fechaCorta(v.fechaConfirmacion)} />
      </FilaDatos>
      {v.importacion ? (
        <Recuadro icono="📄">
          Importación: ovas de {v.importacion.pais} ({v.importacion.proveedor}){v.importacion.certificado ? ` · certificado ${v.importacion.certificado}` : ""}
        </Recuadro>
      ) : null}
      <Recuadro icono="🔔">15 días antes de la entrega te avisaremos para confirmar fecha, lugar y forma de pago. Quien confirma primero, recibe primero.</Recuadro>
      <Pressable
        onPress={() => void servicioCompartir.compartir(mensajeDeVenta(v))}
        accessibilityRole="button"
        style={styles.compartir}
      >
        <Text style={styles.compartirTexto}>Compartir con otro criadero</Text>
      </Pressable>
    </Pantalla>
  );
}

const styles = StyleSheet.create({
  foto: { width: "100%", height: 210, borderRadius: 18, backgroundColor: "#D6E9EC" },
  fila: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 8 },
  codigo: { fontSize: 14, fontWeight: "700", color: colores.textoSuave },
  titulo: { fontSize: 24, fontWeight: "900", color: colores.texto },
  sub: { fontSize: 13, color: colores.textoSuave },
  disponible: { fontSize: 13, fontWeight: "800", color: colores.exitoOscuro },
  compartir: { alignSelf: "center", padding: 10 },
  compartirTexto: { color: colores.primario, fontWeight: "800", fontSize: 15 },
});
