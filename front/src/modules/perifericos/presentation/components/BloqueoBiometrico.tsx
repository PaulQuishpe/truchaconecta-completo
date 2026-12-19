/**
 * COMPONENTE: bloquea la app hasta que la persona se identifique con huella o rostro.
 * Se coloca ALREDEDOR de las pantallas con sesión. Si el teléfono no tiene biometría
 * registrada ("omitido"), deja pasar: no se puede exigir lo que no existe.
 */
import { useCallback, useEffect, useState, type ReactNode } from "react";
import { ActivityIndicator, Image, StyleSheet, Text, View } from "react-native";

import { Boton } from "@/shared/components/Boton";
import { colores } from "@/shared/theme/colores";
import { imagenes } from "@/shared/theme/imagenes";

import { servicioBiometria } from "../../composicion";
import type { ServicioBiometria } from "../../application/servicios/ServicioBiometria";

type Estado = "verificando" | "bloqueado" | "abierto";

type Props = {
  children: ReactNode;
  /** Qué hacer si la persona no puede identificarse (cerrar la sesión). */
  alSalir: () => void;
  /** false = no pedir huella (por ejemplo, justo después de iniciar sesión con contraseña). */
  activo?: boolean;
  servicio?: Pick<ServicioBiometria, "desbloquear">;
};

export function BloqueoBiometrico({ children, alSalir, activo = true, servicio = servicioBiometria }: Props) {
  const [estado, setEstado] = useState<Estado>(activo ? "verificando" : "abierto");

  const verificar = useCallback(async () => {
    setEstado("verificando");
    const resultado = await servicio.desbloquear();
    setEstado(resultado === "rechazado" ? "bloqueado" : "abierto");
  }, [servicio]);

  useEffect(() => {
    if (activo) void verificar();
  }, [activo, verificar]);

  if (estado === "abierto") return <>{children}</>;

  return (
    <View style={styles.pantalla}>
      {estado === "verificando" ? (
        <ActivityIndicator size="large" color={colores.primario} />
      ) : (
        <View style={styles.caja}>
          <Image source={imagenes.truchaSalto} style={styles.imagen} resizeMode="contain" />
          <Text style={styles.titulo}>App bloqueada</Text>
          <Text style={styles.texto}>Confirma tu identidad para continuar.</Text>
          <Boton titulo="Reintentar" onPress={() => void verificar()} />
          <Boton titulo="Cerrar sesión" variante="peligro" onPress={alSalir} />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  pantalla: { flex: 1, justifyContent: "center", alignItems: "center", padding: 24, backgroundColor: colores.fondo },
  caja: { gap: 14, width: "100%", maxWidth: 360 },
  imagen: { width: "100%", height: 200 },
  titulo: { fontSize: 24, fontWeight: "800", color: colores.texto },
  texto: { fontSize: 15, color: colores.textoSuave },
});
