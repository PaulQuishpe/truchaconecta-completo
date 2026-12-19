/**
 * HOOK: carga datos de la API con estado de carga, error y "Reintentar".
 * Recarga sola cada vez que la pantalla vuelve a verse (useFocusEffect), así al volver de un
 * formulario la lista ya muestra el cambio.
 */
import { useFocusEffect } from "expo-router";
import { useCallback, useRef, useState } from "react";

import { mensajeDeError } from "../errores";

export function useCarga<T>(cargar: () => Promise<T>, dependencias: unknown[] = []) {
  const [datos, setDatos] = useState<T | null>(null);
  const [cargando, setCargando] = useState(true);
  const [refrescando, setRefrescando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const primera = useRef(true);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const ejecutar = useCallback(cargar, dependencias);

  const recargar = useCallback(
    async (manual = false) => {
      if (manual) setRefrescando(true);
      else if (primera.current) setCargando(true);
      setError(null);
      try {
        setDatos(await ejecutar());
      } catch (e) {
        setError(mensajeDeError(e));
      } finally {
        primera.current = false;
        setCargando(false);
        setRefrescando(false);
      }
    },
    [ejecutar],
  );

  useFocusEffect(
    useCallback(() => {
      void recargar();
    }, [recargar]),
  );

  return { datos, setDatos, cargando, refrescando, error, recargar: () => recargar(true) };
}
