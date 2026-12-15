export interface ComprobanteStorage {
  /** Guarda la imagen y devuelve la ruta con la que luego se recupera. */
  subir(usuarioId: string, reservaId: string, base64: string, tipo: string): Promise<string>;
  /** URL temporal para mostrar el comprobante. */
  obtenerUrl(ruta: string): Promise<string>;
}
