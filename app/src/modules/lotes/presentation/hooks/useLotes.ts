import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";

import { mensajeDeError } from "@/shared/errores";

import { obtenerLotes } from "../../composicion";
import type { Lote } from "../../domain/entities/Lote";

export function useLotes() {
  const [lotes, setLotes] = useState<Lote[]>([]);
  const [cargando, setCargando] = useState(true);
  const [refrescando, setRefrescando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const cargar = useCallback(async () => {
    try {
      setLotes(await obtenerLotes.ejecutar());
      setError(null);
    } catch (e) {
      setError(mensajeDeError(e));
    } finally {
      setCargando(false);
    }
  }, []);

  // Recarga cada vez que la pantalla vuelve a estar a la vista.
  useFocusEffect(
    useCallback(() => {
      void cargar();
    }, [cargar]),
  );

  async function refrescar() {
    setRefrescando(true);
    await cargar();
    setRefrescando(false);
  }

  return { lotes, cargando, refrescando, error, refrescar };
}
