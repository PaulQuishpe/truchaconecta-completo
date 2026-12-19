/** Solo para administradores: un criadero que llegue aquí por enlace vuelve al inicio. */
import { Redirect } from "expo-router";

import { useAuth } from "@/modules/auth/presentation/AuthContext";
import { AdministradoresScreen } from "@/modules/auth/presentation/screens/AdministradoresScreen";

export default function Administradores() {
  const { esAdmin } = useAuth();
  if (!esAdmin) return <Redirect href="/" />;
  return <AdministradoresScreen />;
}
