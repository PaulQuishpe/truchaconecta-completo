/** La misma ruta para los dos roles: el criadero ve el detalle para reservar; el administrador, el panel. */
import { useLocalSearchParams } from "expo-router";

import { useAuth } from "@/modules/auth/presentation/AuthContext";
import { DetalleVentaScreen } from "@/modules/ventas/presentation/screens/DetalleVentaScreen";
import { PanelVentaScreen } from "@/modules/ventas/presentation/screens/PanelVentaScreen";

export default function Venta() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { esAdmin } = useAuth();
  return esAdmin ? <PanelVentaScreen id={id} /> : <DetalleVentaScreen id={id} />;
}
