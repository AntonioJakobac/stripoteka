import './src/load-env.js';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    globals: true,
    root: './',
    include: ['**/*.e2e-spec.ts'],
    // A test may wait for the import of 1000 comics in another file to free the catalog.
    testTimeout: 20_000,
  },
});
