import { Injectable } from '@nestjs/common';
import { fold } from '../common/search-text.js';
import { Prisma } from '../generated/prisma/client.js';
import { inCatalogTransaction } from '../prisma/catalog-transaction.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { EditionWriter } from './edition-writer.js';

const listItem = {
  id: true,
  slug: true,
  title: true,
  number: true,
  year: true,
  series: {
    select: {
      id: true,
      name: true,
      publisher: { select: { id: true, name: true } },
    },
  },
} as const;

/** A search without a single letter or digit finds nothing, but no search finds all. */
const containing = (search: string) => {
  const contains = fold(search);
  return search && !contains ? { in: [] } : { contains };
};

const matching = (search: string): Prisma.EditionWhereInput => ({
  OR: [
    { searchText: containing(search) },
    { series: { searchText: containing(search) } },
  ],
});

@Injectable()
export class AdminEditionsRepository {
  constructor(private readonly prisma: PrismaService) {}

  count(search: string) {
    return this.prisma.edition.count({ where: matching(search) });
  }

  findNewest(search: string, skip: number, take: number) {
    return this.prisma.edition.findMany({
      where: matching(search),
      orderBy: { id: 'desc' },
      skip,
      take,
      select: listItem,
    });
  }

  findById(id: number) {
    return this.prisma.edition.findUnique({
      where: { id },
      select: {
        ...listItem,
        pageCount: true,
        coverName: true,
        coverSource: true,
        coverAllowed: true,
        authors: {
          select: { role: true, author: { select: { name: true } } },
        },
        work: {
          select: {
            id: true,
            title: true,
            year: true,
            description: true,
            _count: { select: { editions: true } },
          },
        },
      },
    });
  }

  findWorks(search: string, take: number) {
    return this.prisma.work.findMany({
      where: {
        OR: [
          { searchText: containing(search) },
          { editions: { some: matching(search) } },
        ],
      },
      orderBy: { id: 'desc' },
      take,
      select: {
        id: true,
        title: true,
        year: true,
        editions: {
          select: {
            title: true,
            number: true,
            series: { select: { name: true } },
          },
          orderBy: { id: 'asc' },
        },
      },
    });
  }

  /** Everything the work does is saved together, or not at all when it throws. */
  write<T>(work: (writer: EditionWriter) => Promise<T>) {
    return inCatalogTransaction(this.prisma, (transaction) =>
      work(new EditionWriter(transaction)),
    );
  }
}
