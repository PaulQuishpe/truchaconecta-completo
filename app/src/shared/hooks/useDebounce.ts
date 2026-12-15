import { useEffect, useState } from "react";

/**
 * DEBOUNCE: devuelve el valor solo cuando deja de cambiar durante "ms" milisegundos.
 * Así la lista no pide datos al servidor en cada tecla, sino 0,4 s después de la última.
 */
export function useDebounce<T>(valor: T, ms = 400): T {
  const [estable, setEstable] = useState(valor);
  useEffect(() => {
    const temporizador = setTimeout(() => setEstable(valor), ms);
    return () => clearTimeout(temporizador); // si llega otra tecla, se cancela la espera anterior
  }, [valor, ms]);
  return estable;
}
