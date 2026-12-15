/** ADAPTADOR: menú "Compartir" del sistema con Share de React Native (no necesita paquete). */
import { Share } from "react-native";

import type { Compartidor, MensajeCompartido } from "../../domain/ports";

export class CompartirNativo implements Compartidor {
  async compartir({ titulo, texto }: MensajeCompartido): Promise<boolean> {
    const r = await Share.share({ title: titulo, message: texto });
    return r.action === Share.sharedAction;
  }
}
