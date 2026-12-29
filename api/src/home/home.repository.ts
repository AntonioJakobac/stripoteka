import { Injectable } from '@nestjs/common';
import { coverFields } from '../covers/cover-fields.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { bestFirst, bestRated } from '../ratings/best-rated.js';
import { shownEdition } from '../ratings/shown-edition.js';

/** Puts rows in the order of `ids`. A row may be deleted after its id was read. */
function inOrder<T extends { id: number }>(ids: number[], rows: T[]) {
  const byId = new Map(rows.map((row) => [row.id, row]));
  return ids.flatMap((id) => byId.get(id) ?? []);
}

@Injectable()
export class HomeRepository {
  constructor(private readonly prisma: PrismaService) {}

  /** One comic from each series, and nothing from after `lastYear`. */
  async findNewest(lastYear: number, take: number) {
    const found = await this.prisma.$queryRaw<{ id: number }[]>`
      SELECT "id" FROM (
        SELECT DISTINCT ON ("seriesId") "id", "year" FROM "Edition"
        WHERE "year" <= ${lastYear}
        ORDER BY "seriesId", "year" DESC, "number" DESC NULLS LAST, "id" DESC
      ) AS "newest"
      ORDER BY "year" DESC, "id" DESC LIMIT ${take}`;
    const ids = found.map(({ id }) => id);
    const editions = await this.prisma.edition.findMany({
      where: { id: { in: ids } },
      select: {
        id: true,
        slug: true,
        title: true,
        number: true,
        ...coverFields,
        series: {
          select: { name: true, publisher: { select: { name: true } } },
        },
      },
    });
    return inOrder(ids, editions);
  }

  async findTopRated(take: number) {
    const totals = await this.prisma.$queryRaw<
      { workId: number; sum: number; count: number }[]
    >`
      SELECT "workId", "sum", "count" FROM ${bestRated}
      ORDER BY ${bestFirst} LIMIT ${take}`;
    const works = await this.prisma.work.findMany({
      where: { id: { in: totals.map(({ workId }) => workId) } },
      select: {
        id: true,
        editions: {
          ...shownEdition,
          select: {
            slug: true,
            title: true,
            number: true,
            ...coverFields,
            series: { select: { name: true } },
          },
        },
      },
    });
    const byId = new Map(works.map((work) => [work.id, work.editions]));
    return totals.map(({ workId, sum, count }) => ({
      sum,
      count,
      editions: byId.get(workId) ?? [],
    }));
  }

  /** The newest review of each reader, and of those the newest ones. */
  async findReviews(take: number) {
    const found = await this.prisma.$queryRaw<{ id: number }[]>`
      SELECT "id" FROM (
        SELECT DISTINCT ON ("userId") "id", "reviewedAt" FROM "Rating"
        WHERE "review" IS NOT NULL
        ORDER BY "userId", "reviewedAt" DESC, "id" DESC
      ) AS "newest"
      ORDER BY "reviewedAt" DESC, "id" DESC LIMIT ${take}`;
    const ids = found.map(({ id }) => id);
    const ratings = await this.prisma.rating.findMany({
      where: { id: { in: ids }, review: { not: null } },
      select: {
        id: true,
        value: true,
        review: true,
        user: { select: { shelfName: true, slug: true } },
        work: {
          select: {
            editions: {
              ...shownEdition,
              select: {
                slug: true,
                title: true,
                number: true,
                series: { select: { name: true } },
              },
            },
          },
        },
      },
    });
    return inOrder(ids, ratings);
  }
}
