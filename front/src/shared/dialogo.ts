/**
 * DIÁLOGOS que funcionan en el CELULAR y en el COMPUTADOR (navegador).
 * Alert.alert de React Native no hace nada en la versión web; aquí se usa window.alert/confirm.
 */
import { Alert, Platform } from "react-native";

const esWeb = Platform.OS === "web";

/** Mensaje con un solo botón «Entendido». */
export function avisar(titulo: string, mensaje = ""): void {
  if (esWeb) {
    window.alert(mensaje ? `${titulo}\n\n${mensaje}` : titulo);
    return;
  }
  Alert.alert(titulo, mensaje || undefined, [{ text: "Entendido" }]);
}

/** Pregunta Sí/No. Devuelve true si la persona acepta. */
export function confirmar(
  titulo: string,
  mensaje: string,
  { si = "Sí", no = "No", peligro = false }: { si?: string; no?: string; peligro?: boolean } = {},
): Promise<boolean> {
  if (esWeb) return Promise.resolve(window.confirm(`${titulo}\n\n${mensaje}`));
  return new Promise((resolver) => {
    Alert.alert(
      titulo,
      mensaje,
      [
        { text: no, style: "cancel", onPress: () => resolver(false) },
        { text: si, style: peligro ? "destructive" : "default", onPress: () => resolver(true) },
      ],
      { cancelable: true, onDismiss: () => resolver(false) },
    );
  });
}
