import '../load-env.js';
import { UsersRepository } from '../auth/users.repository.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { setEditor } from './set-editor.js';

const prisma = new PrismaService();
try {
  const users = new UsersRepository(prisma);
  console.log(await setEditor(users, process.argv.slice(2)));
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}
