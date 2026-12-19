import { useLocalSearchParams } from "expo-router";

import { FormularioVentaScreen } from "@/modules/ventas/presentation/screens/FormularioVentaScreen";

export default function EditarVenta() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <FormularioVentaScreen id={id} />;
}
