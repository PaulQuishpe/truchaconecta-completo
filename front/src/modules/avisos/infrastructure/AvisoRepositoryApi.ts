import { peticion } from "@/core/api/clienteApi";

import type { AvisoRepository, BandejaAvisos } from "../domain/Aviso";

export class AvisoRepositoryApi implements AvisoRepository {
  bandeja(): Promise<BandejaAvisos> {
    return peticion<BandejaAvisos>("GET", "/avisos/");
  }

  async marcarLeido(id: number): Promise<void> {
    await peticion<void>("POST", `/avisos/${id}/leido/`);
  }

  async marcarTodos(): Promise<void> {
    await peticion<void>("POST", "/avisos/leer-todos/");
  }

  async registrarCelular(token: string): Promise<void> {
    await peticion<void>("POST", "/avisos/dispositivos/", { token });
  }

  async olvidarCelular(token: string): Promise<void> {
    await peticion<void>("DELETE", "/avisos/dispositivos/", { token });
  }
}
