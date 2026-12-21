import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { defineConfig, devices } from '@playwright/test';

const API_URL = 'http://localhost:3100';
const SITE_URL = 'http://localhost:3101';

export default defineConfig({
  testDir: 'tests',
  globalTeardown: './tests/delete-accounts.ts',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  reporter: process.env.CI ? [['github'], ['list']] : 'list',
  use: {
    ...devices['Desktop Chrome'],
    baseURL: SITE_URL,
    trace: 'retain-on-failure',
  },
  projects: [
    { name: 'site', testIgnore: 'admin-*.spec.ts' },
    {
      // These add records to the shared catalog, which other tests expect to stay the same.
      name: 'admin',
      testMatch: 'admin-*.spec.ts',
      dependencies: ['site'],
    },
  ],
  webServer: [
    {
      command: 'npm run seed && node dist/main.js',
      cwd: '../api',
      env: {
        PORT: '3100',
        SITE_ORIGIN: SITE_URL,
        // All tests share one address, so only the limit per email stays as it is.
        SIGN_INS_PER_ADDRESS: '10000',
        SIGN_UPS_PER_ADDRESS: '10000',
        COVERS_DIR: join(tmpdir(), 'stripoteka-test-covers'),
      },
      url: `${API_URL}/series`,
    },
    {
      command: 'npx next start -p 3101',
      env: { API_URL },
      url: SITE_URL,
    },
    {
      // Its API does not exist, so this site shows what happens when the server is down.
      command: 'npx next start -p 3102',
      // The slash at the end is easy to leave in the settings, and must not matter.
      env: { API_URL: 'http://localhost:3103/' },
      port: 3102,
    },
  ],
});
