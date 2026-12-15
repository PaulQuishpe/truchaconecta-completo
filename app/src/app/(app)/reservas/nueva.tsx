import { useLocalSearchParams } from "expo-router";

import { FormularioReservaScreen } from "@/modules/reservas/presentation/screens/FormularioReservaScreen";

export default function NuevaReserva() {
  const { loteId } = useLocalSearchParams<{ loteId: string }>();
  return <FormularioReservaScreen loteId={loteId} />;
}
