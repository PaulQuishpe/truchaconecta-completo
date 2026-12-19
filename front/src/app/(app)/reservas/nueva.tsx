import { useLocalSearchParams } from "expo-router";

import { ReservarScreen } from "@/modules/reservas/presentation/screens/ReservarScreen";

export default function NuevaReserva() {
  const { ventaId } = useLocalSearchParams<{ ventaId: string }>();
  return <ReservarScreen ventaId={ventaId} />;
}
