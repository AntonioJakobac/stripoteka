import { Injectable } from '@nestjs/common';
import { sortByName } from '../common/sorting.js';
import { EditionWriter } from '../editions/edition-writer.js';
import { Prisma } from '../generated/prisma/client.js';
import { inCatalogTransaction } from '../prisma/catalog-transaction.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { Catalog } from './import-places.js';
import { ImportRow } from './import-row.js';

/** Shorter than the site waits, so that nothing is saved after it gives up. */
const TIMEOUT_MS = 50_000;

@Injectable()
export class ImportRepository {
  constructor(private readonly prisma: PrismaService) {}

  /** Waits until no one else changes the catalog. Nothing is saved when the work throws. */
  run<T>(work: (transaction: ImportTransaction) => Promise<T>) {
    return inCatalogTransaction(
      this.prisma,
      (transaction) => work(new ImportTransaction(transaction)),
      TIMEOUT_MS,
    );
  }
}

export class ImportTransaction {
  readonly writer: EditionWriter;

  constructor(private readonly transaction: Prisma.TransactionClient) {
    this.writer = new EditionWriter(transaction);
  }

  async readCatalog(rows: ImportRow[]): Promise<Catalog> {
    const select = { id: true, name: true } as const;
    const publishers = await this.transaction.publisher.findMany({ select });
    const series = await this.transaction.series.findMany({
      select: { ...select, publisherId: true },
    });
    const authors = await this.transaction.author.findMany({ select });
    const editions = await this.findEditions(rows.map((row) => row.series));
    const works = await this.findWorks(rows.flatMap(({ work }) => work ?? []));
    const key = await this.keysOf([
      ...[...publishers, ...series, ...authors].map(({ name }) => name),
      ...editions.flatMap(({ title, work }) => [title, work.title]),
      ...works.map(({ title }) => title),
      ...rows.flatMap((row) => [
        row.publisher,
        row.series,
        row.title,
        row.work ?? '',
        ...row.authors.map(({ name }) => name),
      ]),
    ]);
    return { publishers, series, authors, editions, works, key };
  }

  /**
   * The names as the database compares them. It disagrees with JavaScript about
   * a few letters, like İ, and two names that it finds the same would stop the import.
   */
  private async keysOf(names: string[]) {
    const distinct = [...new Set(names)];
    const rows = await this.transaction.$queryRaw<{ key: string }[]>`
      SELECT lower("name") AS "key"
      FROM unnest(${distinct}::text[]) WITH ORDINALITY AS "names"("name", "place")
      ORDER BY "place"`;
    const keys = new Map(rows.map(({ key }, place) => [distinct[place], key]));
    return (name: string) => {
      const key = keys.get(name);
      if (key === undefined) {
        throw new Error('The database has not seen this name');
      }
      return key;
    };
  }

  /** All comics of the series with these names, at any publisher. */
  private async findEditions(seriesNames: string[]) {
    const found = await this.transaction.$queryRaw<{ id: number }[]>`
      SELECT "id" FROM "Series" WHERE lower("name") IN
        (SELECT lower("name") FROM unnest(${seriesNames}::text[]) AS "names"("name"))`;
    const editions = await this.transaction.edition.findMany({
      where: { seriesId: { in: found.map(({ id }) => id) } },
      orderBy: { id: 'asc' },
      select: {
        id: true,
        seriesId: true,
        title: true,
        number: true,
        year: true,
        pageCount: true,
        authors: {
          select: { role: true, author: { select: { name: true } } },
          orderBy: [{ authorId: 'asc' }, { role: 'asc' }],
        },
        work: { select: { id: true, title: true } },
      },
    });
    return editions.map(({ authors, ...edition }) => ({
      ...edition,
      authors: sortByName(
        authors.map(({ author, role }) => ({ name: author.name, role })),
      ),
    }));
  }

  /** The stories with these titles, each with the comic that was added first. */
  private async findWorks(titles: string[]) {
    const found = await this.transaction.$queryRaw<{ id: number }[]>`
      SELECT "id" FROM "Work" WHERE lower("title") IN
        (SELECT lower("title") FROM unnest(${titles}::text[]) AS "titles"("title"))`;
    const works = await this.transaction.work.findMany({
      where: { id: { in: found.map(({ id }) => id) }, editions: { some: {} } },
      orderBy: { id: 'asc' },
      select: {
        id: true,
        title: true,
        editions: {
          select: {
            title: true,
            number: true,
            series: { select: { name: true } },
          },
          orderBy: { id: 'asc' },
          take: 1,
        },
      },
    });
    return works.map(({ editions, ...work }) => {
      const [{ series, title, number }] = editions;
      return { ...work, edition: { seriesName: series.name, title, number } };
    });
  }
}
