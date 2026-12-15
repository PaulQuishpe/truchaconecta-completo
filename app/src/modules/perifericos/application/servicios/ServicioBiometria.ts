/**
 * SERVICIO DE BIOMETRÍA
 * La huella NO reemplaza al login: es una capa extra para que otra persona no vea los datos
 * si toma el teléfono desbloqueado. La sesión sigue guardada; la huella decide si se muestra.
 */
import type { ProveedorBiometria } from "../../domain/ports";

export type ResultadoBiometria =
  | "omitido" // el teléfono no tiene biometría registrada: se deja pasar
  | "autenticado"
  | "rechazado";

export class ServicioBiometria {
  constructor(private readonly proveedor: ProveedorBiometria) {}

  async desbloquear(): Promise<ResultadoBiometria> {
    try {
      if (!(await this.proveedor.disponible())) return "omitido";
      return (await this.proveedor.autenticar("Confirma tu identidad para abrir TruchaConecta")) ? "autenticado" : "rechazado";
    } catch {
      return "rechazado";
    }
  }
}
