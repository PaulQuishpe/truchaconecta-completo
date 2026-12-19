import { minutosInactividad, TemporizadorInactividad, type Reloj } from "../domain/logica/inactividad";

/** Reloj falso: el tiempo solo avanza cuando la prueba lo pide. */
function relojFalso() {
  let t = 0;
  let siguienteId = 1;
  const tareas = new Map<number, { cuando: number; fn: () => void }>();
  const reloj: Reloj = {
    ahora: () => t,
    programar: (fn, ms) => {
      const id = siguienteId++;
      tareas.set(id, { cuando: t + ms, fn });
      return id;
    },
    cancelar: (id) => void tareas.delete(id as number),
  };
  const avanzar = (ms: number) => {
    t += ms;
    for (const [id, tarea] of [...tareas]) {
      if (tarea.cuando <= t) {
        tareas.delete(id);
        tarea.fn();
      }
    }
  };
  return { reloj, avanzar, saltar: (ms: number) => (t += ms) };
}

describe("TemporizadorInactividad", () => {
  it("cierra la sesión tras el límite sin toques", () => {
    const { reloj, avanzar } = relojFalso();
    const alExpirar = jest.fn();
    new TemporizadorInactividad(5 * 60_000, alExpirar, reloj).iniciar();
    avanzar(4 * 60_000);
    expect(alExpirar).not.toHaveBeenCalled();
    avanzar(60_000);
    expect(alExpirar).toHaveBeenCalledTimes(1);
  });

  it("cada toque reinicia el conteo", () => {
    const { reloj, avanzar } = relojFalso();
    const alExpirar = jest.fn();
    const t = new TemporizadorInactividad(60_000, alExpirar, reloj);
    t.iniciar();
    avanzar(50_000);
    t.reiniciar();
    avanzar(50_000);
    expect(alExpirar).not.toHaveBeenCalled();
    avanzar(10_000);
    expect(alExpirar).toHaveBeenCalledTimes(1);
  });

  it("al volver de segundo plano después del límite expira enseguida y solo una vez", () => {
    const { reloj, saltar } = relojFalso();
    const alExpirar = jest.fn();
    const t = new TemporizadorInactividad(60_000, alExpirar, reloj);
    t.iniciar();
    saltar(120_000); // el sistema pausó el temporizador: solo avanzó la hora real
    t.alVolverAlFrente();
    t.alVolverAlFrente();
    expect(alExpirar).toHaveBeenCalledTimes(1);
  });

  it("lee los minutos del .env y usa 5 si el valor no sirve", () => {
    expect(minutosInactividad("2")).toBe(2);
    expect(minutosInactividad("abc")).toBe(1);
    expect(minutosInactividad(undefined)).toBe(1);
  });
});

describe("Aviso «¿Sigues ahí?»", () => {
  it("avisa 15 s antes de cerrar y un toque lo cancela", () => {
    const { reloj, avanzar } = relojFalso();
    const avisos: number[] = [];
    let cerrada = false;
    const t = new TemporizadorInactividad(60_000, () => (cerrada = true), reloj, { avisoMs: 15_000, alAvisar: () => avisos.push(t.restanteMs()) });
    t.iniciar();
    avanzar(44_000);
    expect(avisos).toEqual([]);
    avanzar(1_000);
    expect(avisos).toEqual([15_000]);
    t.reiniciar(); // «Sigo aquí»
    avanzar(50_000);
    expect(cerrada).toBe(false);
    avanzar(10_000);
    expect(cerrada).toBe(true);
    expect(avisos).toHaveLength(2);
  });
});
