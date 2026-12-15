import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

import { alExpirarSesion } from "@/core/api/clienteApi";

import type { Perfil } from "../domain/entities/Perfil";
import type { DatosLogin, DatosRegistro } from "../domain/rules/validarAuth";
import {
  cerrarSesion as casoCerrarSesion,
  iniciarSesion as casoIniciarSesion,
  obtenerPerfilActual,
  registrarNegociante,
} from "../composicion";
import type { ResultadoIniciarSesion } from "../application/usecases/IniciarSesion";
import type { ResultadoRegistrar } from "../application/usecases/RegistrarNegociante";

type AuthCtx = {
  perfil: Perfil | null;
  cargando: boolean;
  esAdmin: boolean;
  iniciarSesion: (datos: DatosLogin) => Promise<ResultadoIniciarSesion>;
  registrar: (datos: DatosRegistro) => Promise<ResultadoRegistrar>;
  cerrarSesion: () => Promise<void>;
};

const Contexto = createContext<AuthCtx | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [perfil, setPerfil] = useState<Perfil | null>(null);
  const [cargando, setCargando] = useState(true);

  // Al abrir la app: si hay una sesión guardada, entra directo.
  useEffect(() => {
    obtenerPerfilActual
      .ejecutar()
      .then(setPerfil)
      .catch(() => setPerfil(null))
      .finally(() => setCargando(false));
  }, []);

  // Semana 6: si el refresh también venció, el cliente HTTP avisa y se vuelve al login.
  // Stack.Protected se encarga de cambiar de pantalla al quedar "perfil" en null.
  useEffect(() => alExpirarSesion(() => setPerfil(null)), []);

  async function iniciarSesion(datos: DatosLogin) {
    const resultado = await casoIniciarSesion.ejecutar(datos);
    if (resultado.ok) setPerfil(resultado.perfil);
    return resultado;
  }

  async function registrar(datos: DatosRegistro) {
    const resultado = await registrarNegociante.ejecutar(datos);
    if (resultado.ok && resultado.perfil) setPerfil(resultado.perfil);
    return resultado;
  }

  async function cerrarSesion() {
    await casoCerrarSesion.ejecutar();
    setPerfil(null);
  }

  return (
    <Contexto.Provider
      value={{ perfil, cargando, esAdmin: perfil?.rol === "admin", iniciarSesion, registrar, cerrarSesion }}
    >
      {children}
    </Contexto.Provider>
  );
}

export function useAuth(): AuthCtx {
  const ctx = useContext(Contexto);
  if (!ctx) throw new Error("useAuth debe usarse dentro de AuthProvider");
  return ctx;
}
