import { peticion } from "@/core/api/clienteApi";

import type { ComprobanteStorage } from "../../domain/ports/ComprobanteStorage";

// La imagen viaja en base64 dentro del JSON; el servidor la guarda en su disco.
export class ComprobanteStorageApi implements ComprobanteStorage {
  async subir(_usuarioId: string, reservaId: string, base64: string, tipo: string): Promise<string> {
    const { ruta } = await peticion<{ ruta: string }>("POST", "/comprobantes/", { reservaId, base64, tipo });
    return ruta;
  }

  async obtenerUrl(ruta: string): Promise<string> {
    const { url } = await peticion<{ url: string }>("GET", `/comprobantes/url/?ruta=${encodeURIComponent(ruta)}`);
    return url;
  }
}
