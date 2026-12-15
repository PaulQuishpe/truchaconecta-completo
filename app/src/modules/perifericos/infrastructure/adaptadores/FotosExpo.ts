/** ADAPTADOR: cámara y galería con expo-image-picker. */
import * as ImagePicker from "expo-image-picker";

import type { EstadoPermiso, FotoElegida, ProveedorFotos } from "../../domain/ports";

/** Calidad 0.7 (de 0 a 1): reduce el peso para no pasar el límite de 2 MB. */
const OPCIONES: ImagePicker.ImagePickerOptions = { mediaTypes: ["images"], quality: 0.7, allowsEditing: true };

function aFoto(resultado: ImagePicker.ImagePickerResult): FotoElegida | null {
  if (resultado.canceled || resultado.assets.length === 0) return null;
  const archivo = resultado.assets[0];
  const tipo = archivo.mimeType ?? "image/jpeg";
  return {
    uri: archivo.uri,
    nombre: archivo.fileName ?? (tipo === "image/png" ? "foto.png" : "foto.jpg"),
    tipo,
    bytes: archivo.fileSize,
  };
}

export class FotosExpo implements ProveedorFotos {
  async pedirPermisoCamara(): Promise<EstadoPermiso> {
    const respuesta = await ImagePicker.requestCameraPermissionsAsync();
    if (respuesta.granted) return "concedido";
    return respuesta.canAskAgain ? "denegado" : "bloqueado";
  }

  async tomarFoto(): Promise<FotoElegida | null> {
    return aFoto(await ImagePicker.launchCameraAsync(OPCIONES));
  }

  // La galería moderna no pide permiso: el sistema abre su propio selector seguro.
  async elegirDeGaleria(): Promise<FotoElegida | null> {
    return aFoto(await ImagePicker.launchImageLibraryAsync(OPCIONES));
  }
}
