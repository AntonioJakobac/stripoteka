import './src/load-env.js';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    globals: true,
    root: './',
    // The import holds the catalog for seconds, which other files would wait for.
    projects: [
      {
        extends: true,
        test: {
          name: 'e2e',
          include: ['**/*.e2e-spec.ts'],
          exclude: ['**/node_modules/**', '**/import.e2e-spec.ts'],
        },
      },
      {
        extends: true,
        test: {
          name: 'import',
          include: ['**/import.e2e-spec.ts'],
          sequence: { groupOrder: 1 },
        },
      },
    ],
  },
});
