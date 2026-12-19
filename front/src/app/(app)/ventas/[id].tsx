/**
 * La misma ruta para los dos roles:
 *  - Criadero: «Alevines disponibles» (detalle para reservar).
 *  - Administrador: «Venta de alevines» (panel con reservas, entregas y cobros).
 */
import { Stack, useLocalSearchParams } from "expo-router";

import { useAuth } from "@/modules/auth/presentation/AuthContext";
import { DetalleVentaScreen } from "@/modules/ventas/presentation/screens/DetalleVentaScreen";
import { PanelVentaScreen } from "@/modules/ventas/presentation/screens/PanelVentaScreen";

export default function Venta() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { esAdmin } = useAuth();
  return (
    <>
      <Stack.Screen options={{ title: esAdmin ? "Venta de alevines" : "Alevines disponibles" }} />
      {esAdmin ? <PanelVentaScreen id={id} /> : <DetalleVentaScreen id={id} />}
    </>
  );
}
