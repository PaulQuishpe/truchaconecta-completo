import type { AvisoRepository, ProveedorTokenPush } from "../domain/Aviso";

export class ObtenerAvisos {
  constructor(private readonly repo: AvisoRepository) {}
  ejecutar() {
    return this.repo.bandeja();
  }
}

export class MarcarAvisoLeido {
  constructor(private readonly repo: AvisoRepository) {}
  ejecutar(id: number) {
    return this.repo.marcarLeido(id);
  }
}

export class MarcarTodosLeidos {
  constructor(private readonly repo: AvisoRepository) {}
  ejecutar() {
    return this.repo.marcarTodos();
  }
}

/**
 * Registra el celular para recibir notificaciones push. Nunca rompe el inicio de sesión:
 * si no hay permiso o no hay token (Expo Go sin proyecto EAS), solo queda la bandeja de la app.
 */
export class RegistrarCelular {
  private ultimoToken: string | null = null;

  constructor(private readonly repo: AvisoRepository, private readonly proveedor: ProveedorTokenPush) {}

  async ejecutar(): Promise<boolean> {
    try {
      const token = await this.proveedor.obtenerToken();
      if (!token) return false;
      await this.repo.registrarCelular(token);
      this.ultimoToken = token;
      return true;
    } catch {
      return false;
    }
  }

  /** Al cerrar sesión este celular deja de recibir avisos de esa cuenta. */
  async olvidar(): Promise<void> {
    if (!this.ultimoToken) return;
    try {
      await this.repo.olvidarCelular(this.ultimoToken);
    } catch {
      // Sin conexión: el servidor lo borrará cuando Expo informe que el token ya no sirve.
    }
    this.ultimoToken = null;
  }
}
