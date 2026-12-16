/** ADAPTADOR: cámara y galería con expo-image-picker (+ reducción con expo-image-manipulator). */
import { ImageManipulator, SaveFormat } from "expo-image-manipulator";
import * as ImagePicker from "expo-image-picker";

import type { EstadoPermiso, FotoElegida, ProveedorFotos } from "../../domain/ports";

// base64: true -> el picker también entrega el contenido en texto (respaldo si no se puede reducir).
const OPCIONES: ImagePicker.ImagePickerOptions = { mediaTypes: ["images"], quality: 0.3, allowsEditing: true, base64: true };

/** Lado más largo de la foto que se envía: suficiente para la app y pesa ~150–400 KB. */
const LADO_MAXIMO = 1280;

/**
 * Las cámaras actuales sacan fotos de 3 a 6 MB y el servidor acepta máximo 2 MB.
 * Por eso, antes de enviar, se ACHICA la foto y se guarda como JPG comprimido (con su base64).
 * Si la reducción falla, se usa la foto del picker (calidad 0.3, ya liviana).
 */
async function reducir(archivo: ImagePicker.ImagePickerAsset): Promise<FotoElegida> {
  const original: FotoElegida = {
    uri: archivo.uri,
    nombre: archivo.fileName ?? "foto.jpg",
    tipo: archivo.mimeType ?? "image/jpeg",
    bytes: archivo.fileSize,
    base64: archivo.base64 ?? undefined,
  };
  try {
    const contexto = ImageManipulator.manipulate(archivo.uri);
    if (archivo.width >= archivo.height && archivo.width > LADO_MAXIMO) contexto.resize({ width: LADO_MAXIMO });
    else if (archivo.height > LADO_MAXIMO) contexto.resize({ height: LADO_MAXIMO });
    const imagen = await contexto.renderAsync();
    const resultado = await imagen.saveAsync({ compress: 0.7, format: SaveFormat.JPEG, base64: true });
    return { uri: resultado.uri, nombre: "foto.jpg", tipo: "image/jpeg", base64: resultado.base64 ?? original.base64 };
  } catch {
    return original;
  }
}

async function aFoto(resultado: ImagePicker.ImagePickerResult): Promise<FotoElegida | null> {
  if (resultado.canceled || resultado.assets.length === 0) return null;
  return reducir(resultado.assets[0]);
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
