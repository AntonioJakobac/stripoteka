import type { Prisma } from '../generated/prisma/client.js';

/** A rating belongs to a story, but a link needs one edition: the oldest one. */
export const shownEdition = {
  orderBy: [{ year: { sort: 'asc', nulls: 'last' } }, { id: 'asc' }],
  take: 1,
} satisfies Prisma.Work$editionsArgs;
