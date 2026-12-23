import {
  type EditionShelves,
  type Shelves,
  shelvesApi,
} from '@/services/http/shelves';
import { getSessionCookie, getVisitor } from './visitor';

/** What the server knew about the visitor's shelves when it made the page. */
export type KnownShelves = {
  /** When it asked, in milliseconds. */
  at: number;
  /** By the id of the edition. The ones that are missing are on no shelf. */
  editions: Record<number, Shelves>;
};

/** Nothing for guests, and nothing when the API did not clearly say. */
async function knownShelves(
  load: (cookie: string) => Promise<EditionShelves[]>,
): Promise<KnownShelves | undefined> {
  const cookie = await getSessionCookie();
  if (!cookie) {
    return undefined;
  }
  const at = Date.now();
  const [visitor, items] = await Promise.all([
    getVisitor(),
    load(cookie).catch(() => undefined),
  ]);
  const clear =
    typeof visitor === 'object' &&
    Array.isArray(items) &&
    items.every((item) => typeof item?.owned === 'boolean');
  return clear
    ? {
        at,
        editions: Object.fromEntries(
          items.map(({ editionId, owned, read, wanted }) => [
            editionId,
            { owned, read, wanted },
          ]),
        ),
      }
    : undefined;
}

export const shelvesOfEdition = (editionId: number) =>
  knownShelves(async (cookie) => [
    { ...(await shelvesApi.getForEdition(cookie, editionId)), editionId },
  ]);

export const shelvesOfSeries = (seriesId: number) =>
  knownShelves((cookie) => shelvesApi.getForSeries(cookie, seriesId));
