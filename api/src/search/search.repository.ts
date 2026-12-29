import { Injectable } from '@nestjs/common';
import { coverFields } from '../covers/cover-fields.js';
import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { bestFirst, bestRated } from '../ratings/best-rated.js';
import type { Sort } from './sort.pipe.js';

/** What one word of a search may be found as. */
export type Wanted = {
  /** Patterns for LIKE. */
  patterns: string[];
  /** The number of an edition. */
  number: number | null;
};

const link = { select: { slug: true, name: true } } as const;

const tables = Prisma.sql`
  "Edition" JOIN "Series" ON "Series"."id" = "Edition"."seriesId"
  JOIN "Publisher" ON "Publisher"."id" = "Series"."publisherId"`;

const inTitleOrSeries = ({ patterns, number }: Wanted) => Prisma.sql`(
  "Edition"."searchText" LIKE ANY(${patterns}::text[])
  OR "Series"."searchText" LIKE ANY(${patterns}::text[])
  OR "Edition"."number" IS NOT DISTINCT FROM ${number}::int AND ${number !== null})`;

const anywhere = (wanted: Wanted) => Prisma.sql`(
  ${inTitleOrSeries(wanted)}
  OR "Publisher"."searchText" LIKE ANY(${wanted.patterns}::text[])
  OR EXISTS (
    SELECT FROM "EditionAuthor" JOIN "Author" ON "Author"."id" = "authorId"
    WHERE "editionId" = "Edition"."id"
      AND "Author"."searchText" LIKE ANY(${wanted.patterns}::text[])))`;

const every = (words: Wanted[], condition: (word: Wanted) => Prisma.Sql) =>
  Prisma.join([Prisma.sql`true`, ...words.map(condition)], ' AND ');

// The same order of letters as in sorting.ts.
const bySeries = Prisma.sql`
  "Series"."name" COLLATE "sr-Latn-x-icu",
  "Publisher"."name" COLLATE "sr-Latn-x-icu",
  "Series"."id"`;

const byTitle = Prisma.sql`"Edition"."title" COLLATE "sr-Latn-x-icu", "Edition"."id"`;

function orderOf(words: Wanted[], sort?: Sort) {
  if (sort === 'year') {
    return Prisma.sql`"Edition"."year" DESC NULLS LAST, ${bySeries},
      "Edition"."number" DESC NULLS LAST, ${byTitle}`;
  }
  // PostgreSQL refuses to order by a constant, which is what no words would give.
  const titlesFirst = words.length
    ? Prisma.sql`(${every(words, inTitleOrSeries)}) DESC,`
    : Prisma.empty;
  return Prisma.sql`${sort === 'rating' ? Prisma.sql`${bestFirst},` : Prisma.empty}
    ${titlesFirst} ${bySeries},
    "Edition"."number" NULLS LAST, "Edition"."year" NULLS LAST, ${byTitle}`;
}

@Injectable()
export class SearchRepository {
  constructor(private readonly prisma: PrismaService) {}

  async count(words: Wanted[]) {
    const [{ total }] = await this.prisma.$queryRaw<{ total: number }[]>`
      SELECT count(*)::int AS "total" FROM ${tables}
      WHERE ${every(words, anywhere)}`;
    return total;
  }

  async findPage(words: Wanted[], skip: number, take: number, sort?: Sort) {
    const ratings =
      sort === 'rating'
        ? Prisma.sql`LEFT JOIN ${bestRated} ON "BestRated"."workId" = "Edition"."workId"`
        : Prisma.empty;
    const rows = await this.prisma.$queryRaw<{ id: number }[]>`
      SELECT "Edition"."id" FROM ${tables} ${ratings}
      WHERE ${every(words, anywhere)}
      ORDER BY ${orderOf(words, sort)}
      OFFSET ${skip} LIMIT ${take}`;
    const editions = await this.prisma.edition.findMany({
      where: { id: { in: rows.map(({ id }) => id) } },
      select: {
        id: true,
        workId: true,
        slug: true,
        title: true,
        number: true,
        year: true,
        ...coverFields,
        series: { select: { slug: true, name: true, publisher: link } },
        authors: {
          select: { role: true, author: { select: { name: true } } },
        },
      },
    });
    const byId = new Map(editions.map((edition) => [edition.id, edition]));
    // An edition may be deleted between the two queries.
    return rows.flatMap(({ id }) => byId.get(id) ?? []);
  }

  /** Every different word in the names and titles that a search looks through. */
  async findWords() {
    const rows = await this.prisma.$queryRaw<{ word: string }[]>`
      SELECT DISTINCT unnest(string_to_array(trim("searchText"), ' ')) AS "word"
      FROM (
        SELECT "searchText" FROM "Edition"
        UNION ALL SELECT "searchText" FROM "Series"
        UNION ALL SELECT "searchText" FROM "Publisher"
        UNION ALL SELECT "searchText" FROM "Author"
      ) AS "names"`;
    return rows.map(({ word }) => word);
  }
}
