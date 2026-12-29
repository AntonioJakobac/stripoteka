import { Prisma } from '../generated/prisma/client.js';

/** With fewer ratings a story is not among the best, or a single 5 would win. */
const MIN_RATINGS = 3;

/** A table of the stories that may be among the best. `exact` is the average before rounding. */
export const bestRated = Prisma.sql`(
  SELECT "workId", sum("value")::int AS "sum", count(*)::int AS "count",
    sum("value")::float8 / count(*) AS "exact"
  FROM "Rating" GROUP BY "workId" HAVING count(*) >= ${MIN_RATINGS}
) AS "BestRated"`;

/** Editions of one story stay together, because `workId` is the last. */
export const bestFirst = Prisma.sql`
  "BestRated"."exact" DESC NULLS LAST,
  "BestRated"."count" DESC NULLS LAST,
  "BestRated"."workId" NULLS LAST`;
