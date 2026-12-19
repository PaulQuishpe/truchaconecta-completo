import type { Documento, Importacion, NuevaImportacion, VentaDeImportacion } from "../entities/Importacion";

export interface ImportacionRepository {
  listar(anio?: number | null, pais?: string | null): Promise<Importacion[]>;
  obtener(id: string): Promise<Importacion>;
  ventas(id: string): Promise<VentaDeImportacion[]>;
  registrar(datos: NuevaImportacion): Promise<Importacion>;
  actualizar(id: string, datos: Partial<NuevaImportacion>): Promise<Importacion>;
  eliminar(id: string): Promise<void>;
  subirDocumento(id: string, nombre: string, base64: string): Promise<Documento>;
}
