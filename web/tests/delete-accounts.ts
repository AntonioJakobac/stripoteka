import { runSql, TEST_EMAIL_PREFIX } from './database';

export default function deleteAccounts() {
  runSql(`DELETE FROM "User" WHERE "email" LIKE '${TEST_EMAIL_PREFIX}%';`);
}
