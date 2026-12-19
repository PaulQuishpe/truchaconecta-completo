import { useLocalSearchParams } from "expo-router";

import { ConfirmarReservaScreen } from "@/modules/reservas/presentation/screens/ConfirmarReservaScreen";

export default function Confirmar() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <ConfirmarReservaScreen id={id} />;
}
