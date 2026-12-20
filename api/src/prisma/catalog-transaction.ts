import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from './prisma.service.js';

/** Any number, as long as nothing else in the database locks with it. */
const CATALOG_LOCK = 1;

/**
 * Runs the work while no other catalog entry is being added, so two new records
 * cannot pick the same page address. The lock ends with the transaction.
 */
export const inCatalogTransaction = <T>(
  prisma: PrismaService,
  work: (transaction: Prisma.TransactionClient) => Promise<T>,
) =>
  prisma.$transaction(async (transaction) => {
    await transaction.$executeRaw`SELECT pg_advisory_xact_lock(${CATALOG_LOCK}::bigint)`;
    return work(transaction);
  });
