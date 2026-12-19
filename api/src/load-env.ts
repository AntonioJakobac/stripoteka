import { existsSync } from 'node:fs';

// In production the variables come from the host, not from a .env file.
if (existsSync('.env')) {
  process.loadEnvFile();
}
