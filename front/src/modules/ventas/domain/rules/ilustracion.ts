/** Qué ilustración mostrar en una venta SIN foto propia. */
export type IlustracionVenta = "alevinesSaco" | "alevines";

export function ilustracionDeVenta(producto: string, talla: string): IlustracionVenta {
  return `${producto} ${talla}`.toLowerCase().includes("saco") ? "alevinesSaco" : "alevines";
}
