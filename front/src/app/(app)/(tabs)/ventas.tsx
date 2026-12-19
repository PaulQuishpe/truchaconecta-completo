/** ADMINISTRADOR: pestaña «Ventas» (todas sus ventas de alevines). */
import { SafeAreaView } from "react-native-safe-area-context";

import { VentasScreen } from "@/modules/ventas/presentation/screens/VentasScreen";

export default function Ventas() {
  return (
    <SafeAreaView style={{ flex: 1 }} edges={["top"]}>
      <VentasScreen />
    </SafeAreaView>
  );
}
