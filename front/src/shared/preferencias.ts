/**
 * Preferencias pequeñas que NO son secretas (último punto de retiro, bienvenida vista).
 * AsyncStorage funciona en el celular y en el navegador. Nunca guarda tokens: eso va en almacenSeguro.
 */
import AsyncStorage from "@react-native-async-storage/async-storage";

export const preferencias = {
  async leer(clave: string): Promise<string | null> {
    try {
      return await AsyncStorage.getItem(`truchaconecta.${clave}`);
    } catch {
      return null;
    }
  },
  async guardar(clave: string, valor: string): Promise<void> {
    try {
      await AsyncStorage.setItem(`truchaconecta.${clave}`, valor);
    } catch {
      // Si no se puede guardar, la app sigue funcionando: solo no recordará la preferencia.
    }
  },
};
