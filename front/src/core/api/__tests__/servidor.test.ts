import { despertar, esperaMaxima, estadoServidor, reiniciarEstadoServidor } from "../servidor";

const respuesta = (tipo: string, ok = true) => ({ ok, headers: { get: () => tipo } }) as unknown as Response;

describe("despertar el servidor en la nube", () => {
  let reloj = 0;
  const espera = async (ms: number) => {
    reloj += ms;
  };
  const ahora = () => reloj;

  beforeEach(() => {
    reiniciarEstadoServidor();
    reloj = 0;
  });

  it("mientras Render muestra su página de espera (HTML) sigue esperando; con JSON queda despierto", async () => {
    const llamadas = [respuesta("text/html"), respuesta("text/html"), respuesta("application/json")];
    globalThis.fetch = jest.fn(async () => llamadas.shift()!) as unknown as typeof fetch;
    expect(esperaMaxima(15000)).toBe(90000);
    await expect(despertar("https://x/api", espera, ahora)).resolves.toBe(true);
    expect(estadoServidor()).toBe("despierto");
    expect(esperaMaxima(15000)).toBe(15000);
    expect(globalThis.fetch).toHaveBeenCalledTimes(3);
  });

  it("sin internet se rinde a los 90 s y lo indica", async () => {
    globalThis.fetch = jest.fn(async () => {
      throw new TypeError("Network request failed");
    }) as unknown as typeof fetch;
    await expect(despertar("https://x/api", espera, ahora)).resolves.toBe(false);
    expect(estadoServidor()).toBe("sin_conexion");
  });
});
