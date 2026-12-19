/** ADMINISTRADOR: historial de importaciones (filtros por año y país) y botón "Nueva". */
import { useRouter } from "expo-router";
import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";

import { Boton } from "@/shared/components/Boton";
import { Chips } from "@/shared/components/Chips";
import { Cargando, ErrorConReintento, Vacio } from "@/shared/components/Estados";
import { Etiqueta } from "@/shared/components/Etiqueta";
import { Pantalla } from "@/shared/components/Pantalla";
import { Tarjeta } from "@/shared/components/Tarjeta";
import { dinero, fechaCorta, miles } from "@/shared/formatos";
import { useCarga } from "@/shared/hooks/useCarga";
import { colores } from "@/shared/theme/colores";
import { imagenes } from "@/shared/theme/imagenes";

import { obtenerImportaciones } from "../../composicion";

const ANIO = new Date().getFullYear();

function Cifra({ etiqueta, valor, color }: { etiqueta: string; valor: string; color?: string }) {
  return (
    <View style={styles.cifra}>
      <Text style={styles.cifraEtiqueta}>{etiqueta}</Text>
      <Text style={[styles.cifraValor, color ? { color } : null]}>{valor}</Text>
    </View>
  );
}

export function ImportacionesScreen() {
  const router = useRouter();
  const [anio, setAnio] = useState<string>(String(ANIO));
  const [pais, setPais] = useState("todos");
  const carga = useCarga(() => obtenerImportaciones.ejecutar(anio === "todos" ? null : Number(anio)), [anio]);
  const lista = carga.datos ?? [];
  const paises = Array.from(new Set(lista.map((i) => i.pais))).sort();
  const visibles = pais === "todos" ? lista : lista.filter((i) => i.pais === pais);

  return (
    <Pantalla refrescando={carga.refrescando} alRefrescar={() => void carga.recargar()} pie={<Boton titulo="📦 Registrar nueva importación" variante="primario" onPress={() => router.push("/importaciones/nueva")} />}>
      <Chips
        opciones={[String(ANIO + 1), String(ANIO), String(ANIO - 1), "todos"].map((a) => ({ valor: a, texto: a === "todos" ? "Todos los años" : a }))}
        valor={anio}
        onChange={(v) => { setAnio(v); setPais("todos"); }}
      />
      {paises.length > 1 ? <Chips opciones={[{ valor: "todos", texto: "Todos los países" }, ...paises.map((p) => ({ valor: p, texto: p }))]} valor={pais} onChange={setPais} /> : null}
      {carga.cargando ? (
        <Cargando />
      ) : carga.error ? (
        <ErrorConReintento mensaje={carga.error} alReintentar={() => void carga.recargar()} />
      ) : visibles.length === 0 ? (
        <Vacio imagen={imagenes.ovaOjada} texto="No hay importaciones en este periodo." />
      ) : (
        visibles.map((i) => {
          const cerrada = i.numVentas > 0 && i.sinAsignar === 0 && i.reservados >= i.aLaVenta;
          return (
            <Tarjeta key={i.id} onPress={() => router.push({ pathname: "/importaciones/[id]", params: { id: i.id } })} etiqueta={`Importación ${i.codigo}`}>
              <View style={styles.fila}>
                <Text style={styles.titulo} numberOfLines={1}>{i.pais} · {i.proveedor}</Text>
                <Etiqueta texto={i.numVentas === 0 ? "Sin ventas" : cerrada ? "Vendida" : "En venta"} tono={i.numVentas === 0 ? "naranja" : cerrada ? "verde" : "azul"} />
              </View>
              <Text style={styles.sub}>{i.codigo} · llegó el {fechaCorta(i.fechaLlegada)}</Text>
              <View style={styles.cifras}>
                <Cifra etiqueta="Ovas" valor={miles(i.cantidadOvas)} />
                <Cifra etiqueta="Costo" valor={dinero(i.costo)} />
                <Cifra etiqueta="Mortalidad" valor={i.mortalidadPorcentaje === null ? "—" : `${String(i.mortalidadPorcentaje).replace(".", ",")} %`} color={colores.avisoTexto} />
              </View>
              <Text style={styles.resumen}>
                {i.numVentas} {i.numVentas === 1 ? "venta" : "ventas"} · {miles(i.aLaVenta)} en ventas abiertas{i.sinAsignar > 0 ? ` · ${miles(i.sinAsignar)} disponibles para vender` : ""}
              </Text>
            </Tarjeta>
          );
        })
      )}
    </Pantalla>
  );
}

const styles = StyleSheet.create({
  fila: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 8 },
  titulo: { flex: 1, fontSize: 16, fontWeight: "900", color: colores.texto },
  sub: { fontSize: 13, color: colores.textoSuave },
  cifras: { flexDirection: "row", gap: 6 },
  cifra: { flex: 1 },
  cifraEtiqueta: { fontSize: 11, color: colores.textoSuave },
  cifraValor: { fontSize: 15, fontWeight: "900", color: colores.texto },
  resumen: { fontSize: 12, fontWeight: "700", color: colores.infoTexto },
});
