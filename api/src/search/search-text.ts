import '../load-env.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { fillSearchText } from './fill-search-text.js';

const prisma = new PrismaService();
try {
  console.log(`Records changed: ${await fillSearchText(prisma)}`);
} finally {
  await prisma.$disconnect();
}
