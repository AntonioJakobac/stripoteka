import { defineConfig, devices } from '@playwright/test';

const API_URL = 'http://localhost:3100';
const SITE_URL = 'http://localhost:3101';

export default defineConfig({
  testDir: 'tests',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  reporter: process.env.CI ? [['github'], ['list']] : 'list',
  use: {
    ...devices['Desktop Chrome'],
    baseURL: SITE_URL,
    trace: 'retain-on-failure',
  },
  webServer: [
    {
      command: 'npm run seed && node dist/main.js',
      cwd: '../api',
      env: { PORT: '3100' },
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
      env: { API_URL: 'http://localhost:3103' },
      port: 3102,
    },
  ],
});
