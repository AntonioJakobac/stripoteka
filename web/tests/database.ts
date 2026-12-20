import { execSync } from 'node:child_process';

/** Tests share the local database, so every account they add has an email with this prefix. */
export const TEST_EMAIL_PREFIX = 'playwright-';

export const runSql = (input: string) =>
  execSync('npx prisma db execute --stdin', { cwd: '../api', input });
