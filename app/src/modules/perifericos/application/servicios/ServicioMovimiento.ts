/** SERVICIO DE MOVIMIENTO: escucha el acelerómetro y avisa SOLO cuando hay una sacudida. */
import { crearDetectorSacudida, type OpcionesSacudida } from "../../domain/logica/detectorSacudida";
import type { ProveedorMovimiento } from "../../domain/ports";

export class ServicioMovimiento {
  constructor(
    private readonly proveedor: ProveedorMovimiento,
    private readonly opciones: OpcionesSacudida = {},
  ) {}

  /** Devuelve la función que apaga el sensor (hay que llamarla al salir de la pantalla). */
  alSacudir(accion: () => void): () => void {
    const huboSacudida = crearDetectorSacudida(this.opciones);
    return this.proveedor.escuchar((muestra) => {
      if (huboSacudida(muestra)) accion();
    });
  }
}
