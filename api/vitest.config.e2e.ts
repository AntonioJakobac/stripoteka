import './src/load-env.js';
import { defineConfig } from 'vitest/config';

// These save the search text of every row, also of rows that other files are deleting.
const FILL_SEARCH_TEXT = ['**/search.e2e-spec.ts', '**/seed.e2e-spec.ts'];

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
          exclude: [
            '**/node_modules/**',
            '**/import.e2e-spec.ts',
            ...FILL_SEARCH_TEXT,
          ],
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
      {
        extends: true,
        test: {
          name: 'search text',
          include: FILL_SEARCH_TEXT,
          sequence: { groupOrder: 2 },
          maxWorkers: 1,
        },
      },
    ],
  },
});
