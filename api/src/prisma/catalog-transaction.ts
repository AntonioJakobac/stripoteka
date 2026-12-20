import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from './prisma.service.js';

/** Any number, as long as nothing else in the database locks with it. */
const CATALOG_LOCK = 1;

/**
 * Every catalog write goes through here, one at a time, so what it has read stays
 * true until it is done: a free page address, or that nobody uses a record. The lock
 * ends with the transaction. Shelves and ratings do not wait for it.
 */
export const inCatalogTransaction = <T>(
  prisma: PrismaService,
  work: (transaction: Prisma.TransactionClient) => Promise<T>,
) =>
  prisma.$transaction(async (transaction) => {
    await transaction.$executeRaw`SELECT pg_advisory_xact_lock(${CATALOG_LOCK}::bigint)`;
    return work(transaction);
  });
