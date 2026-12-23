import { searchTextOf } from '../common/search-text.js';
import { inCatalogTransaction } from '../prisma/catalog-transaction.js';
import { PrismaService } from '../prisma/prisma.service.js';

const TIMEOUT_MS = 10 * 60 * 1000;

type Row = { id: number; searchText: string };

/** Saves the search text of every record where it is missing or out of date. */
export const fillSearchText = (prisma: PrismaService) =>
  inCatalogTransaction(
    prisma,
    async ({ publisher, series, edition, work, author }) => {
      let changed = 0;
      async function fill<T extends Row>(
        rows: T[],
        namesOf: (row: T) => string[],
        save: (change: {
          where: { id: number };
          data: { searchText: string };
        }) => Promise<unknown>,
      ) {
        for (const row of rows) {
          const searchText = searchTextOf(...namesOf(row));
          if (searchText !== row.searchText) {
            await save({ where: { id: row.id }, data: { searchText } });
            changed++;
          }
        }
      }

      const named = { id: true, name: true, searchText: true } as const;
      const titled = { id: true, title: true, searchText: true } as const;
      await fill(
        await publisher.findMany({ select: named }),
        ({ name }) => [name],
        (change) => publisher.update(change),
      );
      await fill(
        await series.findMany({ select: { ...named, altNames: true } }),
        ({ name, altNames }) => [name, ...altNames],
        (change) => series.update(change),
      );
      await fill(
        await edition.findMany({ select: titled }),
        ({ title }) => [title],
        (change) => edition.update(change),
      );
      await fill(
        await work.findMany({ select: titled }),
        ({ title }) => [title],
        (change) => work.update(change),
      );
      await fill(
        await author.findMany({ select: named }),
        ({ name }) => [name],
        (change) => author.update(change),
      );
      return changed;
    },
    TIMEOUT_MS,
  );
