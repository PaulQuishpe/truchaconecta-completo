import { useLocalSearchParams } from "expo-router";

import { FormularioReservaScreen } from "@/modules/reservas/presentation/screens/FormularioReservaScreen";

export default function VerReserva() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <FormularioReservaScreen id={id} />;
}
