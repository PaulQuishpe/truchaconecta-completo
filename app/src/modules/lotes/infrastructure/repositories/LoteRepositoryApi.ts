import { Platform } from "react-native";

import { ErrorApi, peticion } from "@/core/api/clienteApi";
import type { Pagina } from "@/shared/dominio/pagina";

import type { FiltrosLotes, FotoParaSubir, Lote, NuevoLote } from "../../domain/entities/Lote";
import type { BuscadorLotes, GestorFotoLote } from "../../domain/ports/BuscadorLotes";
import type { LoteRepository } from "../../domain/ports/LoteRepository";
import { armarConsulta } from "../consultaLotes";

/**
 * TEORÍA — multipart/form-data: formato HTTP para enviar ARCHIVOS junto con texto.
 * El cuerpo se divide en "partes" con nombre ("foto"). No se escribe el Content-Type a mano:
 * fetch agrega solo el separador (boundary).
 * En el celular, React Native acepta { uri, name, type } como archivo; en la web hay que
 * convertir el archivo local en un Blob real.
 */
async function adjuntarFoto(formulario: FormData, foto: FotoParaSubir): Promise<void> {
  if (Platform.OS === "web") {
    const respuesta = await fetch(foto.uri);
    formulario.append("foto", await respuesta.blob(), foto.nombre);
    return;
  }
  formulario.append("foto", { uri: foto.uri, name: foto.nombre, type: foto.tipo } as unknown as Blob);
}

// El servidor ya responde con la misma forma que usa la app: no hace falta traducir columnas.
export class LoteRepositoryApi implements LoteRepository, BuscadorLotes, GestorFotoLote {
  obtenerTodos(): Promise<Lote[]> {
    return peticion<Lote[]>("GET", "/lotes/");
  }

  /** Semana 6: GET /lotes?search=&estado=&page= -> { count, next, previous, results }. */
  buscar(filtros: FiltrosLotes): Promise<Pagina<Lote>> {
    return peticion<Pagina<Lote>>("GET", `/lotes/${armarConsulta(filtros)}`);
  }

  async obtenerPorId(id: string): Promise<Lote | null> {
    try {
      return await peticion<Lote>("GET", `/lotes/${id}/`);
    } catch (e) {
      // 404 = no existe; 400 = el texto no era un id válido (por ejemplo, un QR ajeno).
      if (e instanceof ErrorApi && (e.estado === 404 || e.estado === 400)) return null;
      throw e;
    }
  }

  crear(lote: NuevoLote): Promise<Lote> {
    return peticion<Lote>("POST", "/lotes/", lote);
  }

  actualizar(id: string, lote: NuevoLote): Promise<Lote> {
    return peticion<Lote>("PUT", `/lotes/${id}/`, lote);
  }

  async eliminar(id: string): Promise<void> {
    await peticion<void>("DELETE", `/lotes/${id}/`);
  }

  /** Semana 7: POST /lotes/:id/foto. El servidor valida que sea JPG/PNG de máximo 2 MB. */
  async subirFoto(id: string, foto: FotoParaSubir): Promise<Lote> {
    // Forma principal: JSON con base64 (la misma que usa el comprobante de pago).
    if (foto.base64) {
      return peticion<Lote>("POST", `/lotes/${id}/foto/`, { base64: foto.base64, tipo: foto.tipo });
    }
    // Respaldo: multipart/form-data.
    const formulario = new FormData();
    await adjuntarFoto(formulario, foto);
    return peticion<Lote>("POST", `/lotes/${id}/foto/`, undefined, { formulario });
  }
}
