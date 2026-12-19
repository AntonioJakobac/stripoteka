import { execSync } from 'node:child_process';

/** Tests share the local database, so every account they add has an email with this prefix. */
export const TEST_EMAIL_PREFIX = 'playwright-';

export default function deleteAccounts() {
  execSync('npx prisma db execute --stdin', {
    cwd: '../api',
    input: `DELETE FROM "User" WHERE "email" LIKE '${TEST_EMAIL_PREFIX}%';`,
  });
}
