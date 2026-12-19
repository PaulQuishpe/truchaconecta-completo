/** Primera pestaña: el ADMINISTRADOR ve sus «Pendientes»; el CRIADERO, las ventas para reservar. */
import { SafeAreaView } from "react-native-safe-area-context";

import { useAuth } from "@/modules/auth/presentation/AuthContext";
import { InicioAdminScreen } from "@/modules/inicio/presentation/InicioAdminScreen";
import { VentasScreen } from "@/modules/ventas/presentation/screens/VentasScreen";

export default function Inicio() {
  const { esAdmin } = useAuth();
  return (
    <SafeAreaView style={{ flex: 1 }} edges={["top"]}>
      {esAdmin ? <InicioAdminScreen /> : <VentasScreen />}
    </SafeAreaView>
  );
}
