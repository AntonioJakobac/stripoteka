import '../load-env.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { assertLocalDatabase } from './assert-local-database.js';
import { catalog } from './catalog.js';
import { seedCatalog } from './seed-catalog.js';

assertLocalDatabase(process.env);

const prisma = new PrismaService();
try {
  await seedCatalog(prisma, catalog);
  console.log(`Editions in the catalog: ${await prisma.edition.count()}`);
} finally {
  await prisma.$disconnect();
}
