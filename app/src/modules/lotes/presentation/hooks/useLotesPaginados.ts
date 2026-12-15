/**
 * HOOK DE LA LISTA (semana 6): búsqueda con debounce, filtro por estado y páginas de 20.
 * Al bajar al final de la lista se pide la página siguiente ("scroll infinito").
 */
import { useFocusEffect } from "expo-router";
import { useCallback, useRef, useState } from "react";

import { mensajeDeError } from "@/shared/errores";
import { useDebounce } from "@/shared/hooks/useDebounce";

import { buscarLotes } from "../../composicion";
import type { EstadoLote, Lote } from "../../domain/entities/Lote";

export function useLotesPaginados() {
  const [texto, setTexto] = useState("");
  const [estado, setEstado] = useState<EstadoLote | null>(null);
  const textoEstable = useDebounce(texto, 400); // espera 0,4 s después de la última tecla

  const [lotes, setLotes] = useState<Lote[]>([]);
  const [pagina, setPagina] = useState(1);
  const [hayMas, setHayMas] = useState(false);
  const [total, setTotal] = useState(0);
  const [cargando, setCargando] = useState(true);
  const [cargandoMas, setCargandoMas] = useState(false);
  const [refrescando, setRefrescando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Cada búsqueda tiene un número. Si llega tarde la respuesta de una búsqueda vieja, se ignora.
  const busquedaActual = useRef(0);

  const cargarPrimera = useCallback(async () => {
    const numero = ++busquedaActual.current;
    try {
      const r = await buscarLotes.ejecutar({ texto: textoEstable, estado, pagina: 1 });
      if (numero !== busquedaActual.current) return;
      setLotes(r.results);
      setTotal(r.count);
      setPagina(1);
      setHayMas(r.next !== null);
      setError(null);
    } catch (e) {
      if (numero === busquedaActual.current) setError(mensajeDeError(e));
    } finally {
      if (numero === busquedaActual.current) setCargando(false);
    }
  }, [textoEstable, estado]);

  // Se carga la página 1 al entrar a la pantalla, al volver a ella (por ejemplo, después de
  // guardar un lote) y cada vez que cambian los filtros (cambia "cargarPrimera").
  useFocusEffect(
    useCallback(() => {
      void cargarPrimera();
    }, [cargarPrimera]),
  );

  async function cargarSiguiente() {
    if (!hayMas || cargandoMas || cargando) return;
    setCargandoMas(true);
    const numero = busquedaActual.current;
    try {
      const r = await buscarLotes.ejecutar({ texto: textoEstable, estado, pagina: pagina + 1 });
      if (numero !== busquedaActual.current) return;
      // Se evita duplicar un lote si la lista cambió entre páginas.
      setLotes((actuales) => [...actuales, ...r.results.filter((n) => !actuales.some((a) => a.id === n.id))]);
      setPagina((p) => p + 1);
      setHayMas(r.next !== null);
    } catch (e) {
      setError(mensajeDeError(e));
    } finally {
      setCargandoMas(false);
    }
  }

  async function refrescar() {
    setRefrescando(true);
    await cargarPrimera();
    setRefrescando(false);
  }

  return { texto, setTexto, estado, setEstado, lotes, total, hayMas, cargando, cargandoMas, refrescando, error, cargarSiguiente, refrescar };
}
