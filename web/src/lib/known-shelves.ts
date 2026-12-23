import {
  type SeriesShelves,
  type Shelves,
  shelvesApi,
} from '@/services/http/shelves';
import { getSessionCookie, getVisitor } from './visitor';

/** What the server knew about the visitor's shelves when it made the page. */
export type KnownShelves = {
  /** When the API read them. Only its clock counts, because others may differ. */
  asOf: number;
  /** By the id of the edition. The ones that are missing are on no shelf. */
  editions: Record<number, Shelves>;
};

/** Nothing for guests, and nothing when the API did not clearly say. */
async function knownShelves(
  load: (cookie: string) => Promise<SeriesShelves>,
): Promise<KnownShelves | undefined> {
  const cookie = await getSessionCookie();
  if (!cookie) {
    return undefined;
  }
  const [visitor, shelves] = await Promise.all([
    getVisitor(),
    load(cookie).catch(() => undefined),
  ]);
  const clear =
    typeof visitor === 'object' &&
    typeof shelves?.asOf === 'number' &&
    Array.isArray(shelves.editions) &&
    shelves.editions.every((item) => typeof item?.owned === 'boolean');
  return clear
    ? {
        asOf: shelves.asOf,
        editions: Object.fromEntries(
          shelves.editions.map(({ editionId, owned, read, wanted }) => [
            editionId,
            { owned, read, wanted },
          ]),
        ),
      }
    : undefined;
}

export const shelvesOfEdition = (editionId: number) =>
  knownShelves(async (cookie) => {
    const shelves = await shelvesApi.getForEdition(editionId, cookie);
    return { asOf: shelves.asOf, editions: [{ ...shelves, editionId }] };
  });

export const shelvesOfSeries = (seriesId: number) =>
  knownShelves((cookie) => shelvesApi.getForSeries(cookie, seriesId));
