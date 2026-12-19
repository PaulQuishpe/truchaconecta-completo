import { useLocalSearchParams } from "expo-router";

import { DetalleReservaScreen } from "@/modules/reservas/presentation/screens/DetalleReservaScreen";

export default function Reserva() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <DetalleReservaScreen id={id} />;
}
