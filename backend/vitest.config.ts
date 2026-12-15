import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["test/**/*.test.ts"],
    setupFiles: ["test/preparar.ts"],
    // Cada archivo en su propio proceso: el límite de intentos y las carpetas temporales no se mezclan.
    pool: "forks",
    // Oculta las líneas "  401: ..." que el manejador de errores imprime a propósito.
    onConsoleLog: (texto) => !/^\s+\d{3}: /.test(texto),
  },
});
