import { useLocalSearchParams } from "expo-router";

import { DetalleImportacionScreen } from "@/modules/importaciones/presentation/screens/DetalleImportacionScreen";

export default function Importacion() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <DetalleImportacionScreen id={id} />;
}
