import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

import { alExpirarSesion } from "@/core/api/clienteApi";
import { registrarCelular } from "@/modules/avisos/composicion";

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
  /** Semana 7: true si la sesión se recuperó al ABRIR la app (ahí se pide la huella). */
  sesionRestaurada: boolean;
  iniciarSesion: (datos: DatosLogin) => Promise<ResultadoIniciarSesion>;
  registrar: (datos: DatosRegistro) => Promise<ResultadoRegistrar>;
  cerrarSesion: () => Promise<void>;
};

const Contexto = createContext<AuthCtx | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [perfil, setPerfil] = useState<Perfil | null>(null);
  const [cargando, setCargando] = useState(true);
  const [sesionRestaurada, setSesionRestaurada] = useState(false);

  // Al abrir la app: si hay una sesión guardada, entra directo.
  useEffect(() => {
    obtenerPerfilActual
      .ejecutar()
      .then((p) => {
        setPerfil(p);
        setSesionRestaurada(p !== null);
      })
      .catch(() => setPerfil(null))
      .finally(() => setCargando(false));
  }, []);

  // Con sesión iniciada, el celular se registra para recibir notificaciones push
  // (nuevas ventas y "Confirma tu reserva"). Si no se puede, queda la bandeja de avisos.
  useEffect(() => {
    if (perfil) void registrarCelular.ejecutar();
  }, [perfil]);

  // Semana 6: si el refresh también venció, el cliente HTTP avisa y se vuelve al login.
  // Stack.Protected se encarga de cambiar de pantalla al quedar "perfil" en null.
  useEffect(() => alExpirarSesion(() => setPerfil(null)), []);

  async function iniciarSesion(datos: DatosLogin) {
    const resultado = await casoIniciarSesion.ejecutar(datos);
    if (resultado.ok) {
      setSesionRestaurada(false); // acaba de escribir su contraseña: no hace falta la huella
      setPerfil(resultado.perfil);
    }
    return resultado;
  }

  async function registrar(datos: DatosRegistro) {
    const resultado = await registrarNegociante.ejecutar(datos);
    if (resultado.ok && resultado.perfil) {
      setSesionRestaurada(false);
      setPerfil(resultado.perfil);
    }
    return resultado;
  }

  async function cerrarSesion() {
    await registrarCelular.olvidar(); // este celular deja de recibir avisos de esta cuenta
    await casoCerrarSesion.ejecutar();
    setPerfil(null);
  }

  return (
    <Contexto.Provider
      value={{ perfil, cargando, esAdmin: perfil?.rol === "admin", sesionRestaurada, iniciarSesion, registrar, cerrarSesion }}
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
