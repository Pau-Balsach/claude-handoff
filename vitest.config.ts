import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['packages/**/test/**/*.test.ts', 'tests/**/*.test.ts', 'apps/extension/test/unit/**/*.test.ts', 'apps/extension/test/dom/**/*.test.ts'],
    environment: 'node',
  },
});
