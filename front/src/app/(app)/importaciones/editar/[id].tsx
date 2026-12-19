import { useLocalSearchParams } from "expo-router";

import { FormularioImportacionScreen } from "@/modules/importaciones/presentation/screens/FormularioImportacionScreen";

export default function EditarImportacion() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <FormularioImportacionScreen id={id} />;
}
