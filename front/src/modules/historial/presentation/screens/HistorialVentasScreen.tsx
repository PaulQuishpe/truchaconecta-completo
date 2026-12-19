/** ADMINISTRADOR: historial de ventas con filtros por fecha (año o rango) y por criadero. */
import { useRouter } from "expo-router";
import { useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";

import { Recuadro } from "@/shared/components/Aviso";
import { Boton } from "@/shared/components/Boton";
import { CampoTexto } from "@/shared/components/CampoTexto";
import { Chips } from "@/shared/components/Chips";
import { Dato, FilaDatos } from "@/shared/components/Dato";
import { Cargando, ErrorConReintento, Vacio } from "@/shared/components/Estados";
import { Etiqueta } from "@/shared/components/Etiqueta";
import { CampoFecha } from "@/shared/components/CampoFecha";
import { Pantalla } from "@/shared/components/Pantalla";
import { Tarjeta } from "@/shared/components/Tarjeta";
import { dinero, fechaCorta, miles } from "@/shared/formatos";
import { useCarga } from "@/shared/hooks/useCarga";
import { colores } from "@/shared/theme/colores";

import { obtenerCriaderos, obtenerHistorialVentas } from "../../composicion";
import { ordenarVentas, rangoDelAnio } from "../../domain/Historial";

const ANIO = new Date().getFullYear();

export function HistorialVentasScreen() {
  const router = useRouter();
  const [periodo, setPeriodo] = useState(String(ANIO));
  const [desde, setDesde] = useState(`${ANIO}-01-01`);
  const [hasta, setHasta] = useState(`${ANIO}-12-31`);
  const [criadero, setCriadero] = useState("todos");
  const rango = periodo === "rango" ? { desde, hasta } : rangoDelAnio(Number(periodo));
  const criaderos = useCarga(() => obtenerCriaderos.ejecutar());
  const carga = useCarga(
    () => obtenerHistorialVentas.ejecutar({ ...rango, criaderoId: criadero === "todos" ? null : Number(criadero) }),
    [rango.desde, rango.hasta, criadero],
  );
  const h = carga.datos;

  return (
    <Pantalla refrescando={carga.refrescando} alRefrescar={() => void carga.recargar()}>
      <Chips
        opciones={[...[ANIO + 1, ANIO, ANIO - 1].map((a) => ({ valor: String(a), texto: String(a) })), { valor: "rango", texto: "Entre fechas" }]}
        valor={periodo}
        onChange={setPeriodo}
      />
      {periodo === "rango" ? (
        <View style={styles.dos}>
          <View style={styles.flex}><CampoFecha etiqueta="Desde" valor={desde} onChange={setDesde} /></View>
          <View style={styles.flex}><CampoFecha etiqueta="Hasta" valor={hasta} onChange={setHasta} minimo={desde} /></View>
        </View>
      ) : null}
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        <Chips
          opciones={[{ valor: "todos", texto: "Todos los criaderos" }, ...(criaderos.datos ?? []).map((c) => ({ valor: String(c.id), texto: c.negocio || c.nombre }))]}
          valor={criadero}
          onChange={setCriadero}
        />
      </ScrollView>

      {carga.cargando ? (
        <Cargando />
      ) : carga.error || !h ? (
        <ErrorConReintento mensaje={carga.error ?? "Sin datos"} alReintentar={() => void carga.recargar()} />
      ) : (
        <>
          <FilaDatos>
            <Dato etiqueta="Alevines vendidos" valor={miles(h.vendidos)} nota={`de ${miles(h.ovasImportadas)} ovas importadas`} color={colores.primario} />
            <Dato etiqueta="Entregados" valor={miles(h.entregados)} nota={`${h.entregas} entregas`} />
          </FilaDatos>
          <FilaDatos>
            <Dato etiqueta="Total cobrado" valor={dinero(h.cobrado)} color={colores.exitoOscuro} />
            <Dato etiqueta="Saldos pendientes" valor={dinero(h.saldo)} color={h.saldo > 0 ? colores.avisoTexto : colores.texto} />
          </FilaDatos>
          {h.mortalidadPorcentaje !== null ? (
            <Recuadro icono="📉" tono="atencion">
              Mortalidad del periodo: {String(h.mortalidadPorcentaje).replace(".", ",")} % (ovas importadas vs. alevines obtenidos)
            </Recuadro>
          ) : null}
          <Text style={styles.subtitulo}>Ventas del {fechaCorta(h.desde)} al {fechaCorta(h.hasta)}</Text>
          {h.ventas.length === 0 ? <Vacio texto="No hay ventas en este periodo." /> : null}
          {ordenarVentas(h.ventas).map((v) => (
            <Tarjeta key={v.id} onPress={() => router.push({ pathname: "/ventas/[id]", params: { id: v.id } })}>
              <View style={styles.fila}>
                <Text style={styles.titulo}>{v.codigo} · {v.talla}</Text>
                <Etiqueta texto={v.estado === "abierta" ? "Abierta" : "Terminada"} tono={v.estado === "abierta" ? "verde" : "gris"} />
              </View>
              <Text style={styles.sub}>
                {v.importacion} · entrega {fechaCorta(v.fechaEntrega)} · {miles(v.vendidos)} vendidos · {miles(v.entregados)} entregados
              </Text>
              <View style={styles.fila}>
                <Text style={styles.cobrado}>Cobrado {dinero(v.cobrado)}</Text>
                <Text style={[styles.saldo, v.saldo > 0 && { color: colores.avisoTexto }]}>Saldo {dinero(v.saldo)}</Text>
              </View>
            </Tarjeta>
          ))}
          <Boton titulo="Actualizar" variante="borde" onPress={() => void carga.recargar()} />
        </>
      )}
    </Pantalla>
  );
}

const styles = StyleSheet.create({
  dos: { flexDirection: "row", gap: 10 },
  flex: { flex: 1 },
  fila: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 8 },
  subtitulo: { fontSize: 15, fontWeight: "900", color: colores.texto },
  titulo: { flex: 1, fontSize: 15, fontWeight: "900", color: colores.texto },
  sub: { fontSize: 13, color: colores.textoSuave },
  cobrado: { fontSize: 13, fontWeight: "800", color: colores.exitoOscuro },
  saldo: { fontSize: 13, fontWeight: "800", color: colores.textoSuave },
});
