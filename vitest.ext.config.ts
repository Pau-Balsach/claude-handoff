import { defineConfig } from 'vitest/config';

// Pruebas que necesitan los builds ya generados (A3, A5, A7). Ejecutar con: npm run test:ext
export default defineConfig({
  test: { include: ['apps/extension/test/build/**/*.test.ts'], environment: 'node' },
});
