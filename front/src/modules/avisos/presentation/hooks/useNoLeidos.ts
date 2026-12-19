/**
 * HOOK: cuántos avisos sin leer tiene el criadero (para la campanita y la pestaña "Avisos").
 * Se actualiza al volver a la app, cada 60 s y cuando otra pantalla llama a refrescarNoLeidos().
 */
import { useEffect, useState } from "react";
import { AppState } from "react-native";

import { useAuth } from "@/modules/auth/presentation/AuthContext";

import { obtenerAvisos } from "../../composicion";

const oyentes = new Set<() => void>();

/** Pide a todas las insignias que vuelvan a consultar (por ejemplo, tras marcar avisos como leídos). */
export function refrescarNoLeidos() {
  oyentes.forEach((o) => o());
}

export function useNoLeidos(): number {
  const { perfil, esAdmin } = useAuth();
  const [cuantos, setCuantos] = useState(0);

  useEffect(() => {
    if (!perfil || esAdmin) return;
    let activo = true;
    const consultar = () => {
      obtenerAvisos
        .ejecutar()
        .then((b) => activo && setCuantos(b.noLeidos))
        .catch(() => undefined); // sin conexión: se deja el número anterior
    };
    consultar();
    oyentes.add(consultar);
    const intervalo = setInterval(consultar, 60000);
    const sub = AppState.addEventListener("change", (e) => e === "active" && consultar());
    return () => {
      activo = false;
      oyentes.delete(consultar);
      clearInterval(intervalo);
      sub.remove();
    };
  }, [perfil, esAdmin]);

  return cuantos;
}
