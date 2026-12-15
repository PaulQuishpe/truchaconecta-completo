import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";

import { mensajeDeError } from "@/shared/errores";

import { obtenerReservas } from "../../composicion";
import type { Reserva } from "../../domain/entities/Reserva";

export function useReservas() {
  const [reservas, setReservas] = useState<Reserva[]>([]);
  const [cargando, setCargando] = useState(true);
  const [refrescando, setRefrescando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const cargar = useCallback(async () => {
    try {
      setReservas(await obtenerReservas.ejecutar());
      setError(null);
    } catch (e) {
      setError(mensajeDeError(e));
    } finally {
      setCargando(false);
    }
  }, []);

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

  return { reservas, cargando, refrescando, error, refrescar };
}
