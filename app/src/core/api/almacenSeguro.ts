/**
 * ALMACÉN SEGURO DE TOKENS
 *
 * TEORÍA — ¿Por qué SecureStore y no AsyncStorage?
 * AsyncStorage guarda texto plano: otra app con acceso root o una copia de seguridad podría
 * leer el token. SecureStore usa el almacén cifrado del sistema (Keystore en Android,
 * Keychain en iOS). En la web no existe, por eso ahí se usa AsyncStorage (solo desarrollo).
 */
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";

import type { AlmacenTokens, Tokens } from "./tokens";

const CLAVE = "truchaconecta.sesion";
/** Clave de la entrega anterior (AsyncStorage, solo el token). Se migra una vez y se borra. */
const CLAVE_ANTERIOR = "token";

const esWeb = Platform.OS === "web";

async function leerTexto(): Promise<string | null> {
  return esWeb ? AsyncStorage.getItem(CLAVE) : SecureStore.getItemAsync(CLAVE);
}

export const almacenSeguro: AlmacenTokens = {
  async leer() {
    const texto = await leerTexto();
    if (texto) {
      try {
        return JSON.parse(texto) as Tokens;
      } catch {
        return null;
      }
    }
    // Migración: si la app venía de la versión anterior, se rescata su token y se borra de AsyncStorage.
    const anterior = await AsyncStorage.getItem(CLAVE_ANTERIOR);
    if (!anterior) return null;
    const tokens: Tokens = { access: anterior, refresh: null };
    await this.guardar(tokens);
    await AsyncStorage.removeItem(CLAVE_ANTERIOR);
    return tokens;
  },

  async guardar(tokens: Tokens) {
    const texto = JSON.stringify(tokens);
    if (esWeb) await AsyncStorage.setItem(CLAVE, texto);
    else await SecureStore.setItemAsync(CLAVE, texto);
  },

  async borrar() {
    if (esWeb) await AsyncStorage.removeItem(CLAVE);
    else await SecureStore.deleteItemAsync(CLAVE);
    await AsyncStorage.removeItem(CLAVE_ANTERIOR);
  },
};
