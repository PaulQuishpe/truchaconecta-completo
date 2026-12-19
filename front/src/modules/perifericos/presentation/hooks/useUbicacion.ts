/**
 * HOOK: usar el GPS desde una pantalla. Guarda el estado (buscando, error) y delega el
 * trabajo al servicio. No contiene reglas de negocio.
 */
import { useCallback, useState } from "react";

import { haptico, servicioUbicacion, type ServicioUbicacionContrato } from "../../composicion";
import { ErrorPeriferico } from "../../domain/errores";
import type { PuntoGps } from "../../domain/ports";

export function useUbicacion(servicio: ServicioUbicacionContrato = servicioUbicacion) {
  const [buscando, setBuscando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [irAjustes, setIrAjustes] = useState(false);

  /** Devuelve la posición, o null si hubo un problema (el mensaje queda en "error"). */
  const obtener = useCallback(async (): Promise<PuntoGps | null> => {
    setBuscando(true);
    setError(null);
    setIrAjustes(false);
    try {
      const punto = await servicio.obtenerPosicionActual();
      void haptico.toque(); // vibración corta: confirma que se leyó la ubicación
      return punto;
    } catch (fallo) {
      setError((fallo as Error).message);
      setIrAjustes(fallo instanceof ErrorPeriferico && fallo.irAjustes);
      void haptico.error();
      return null;
    } finally {
      setBuscando(false);
    }
  }, [servicio]);

  return { buscando, error, irAjustes, obtener };
}
