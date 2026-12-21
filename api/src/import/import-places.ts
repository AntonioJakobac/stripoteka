import { Authors } from './import-authors.js';
import { ImportRow } from './import-row.js';
import {
  ImportErrorDto,
  ImportOtherDto,
  ImportWorkEditionDto,
} from './import.dto.js';

type Named = { id: number; name: string };

export type CatalogEdition = {
  id: number;
  seriesId: number;
  title: string;
  number: number | null;
  year: number | null;
  pageCount: number | null;
  authors: Authors;
  work: { id: number; title: string };
};

/** What the catalog already has, as far as the file is concerned. */
export type Catalog = {
  publishers: Named[];
  series: (Named & { publisherId: number })[];
  authors: Named[];
  editions: CatalogEdition[];
  works: { id: number; title: string; edition: ImportWorkEditionDto }[];
  /** Two names are the same when their keys are. The database makes the keys. */
  key: (name: string) => string;
};

/** Where a row belongs. What is not in the catalog yet is null. */
export type Place = {
  source: ImportRow;
  publisherId: number | null;
  publisherKey: string;
  seriesId: number | null;
  seriesKey: string;
  edition: CatalogEdition | null;
};

/** Names never contain a new line, so it safely separates the parts of a key. */
export const joinKey = (...parts: (string | number)[]) => parts.join('\n');

/** A comic is known by its number, or by its title when it has none. */
const comicKey = ({ title, number }: ImportOtherDto, key: Catalog['key']) =>
  number === null ? joinKey('title', key(title)) : joinKey('number', number);

/** Finds the comic of each row in the catalog. */
export function findPlaces(rows: ImportRow[], catalog: Catalog): Place[] {
  const { key } = catalog;
  const publishers = new Map(
    catalog.publishers.map(({ id, name }) => [key(name), id]),
  );
  const series = new Map(
    catalog.series.map(({ id, name, publisherId }) => [
      joinKey(publisherId, key(name)),
      id,
    ]),
  );
  const editions = new Map(
    catalog.editions.map((edition) => [
      joinKey(edition.seriesId, comicKey(edition, key)),
      edition,
    ]),
  );
  return rows.map((source) => {
    const publisherKey = key(source.publisher);
    const seriesName = key(source.series);
    const publisherId = publishers.get(publisherKey) ?? null;
    const seriesId =
      publisherId === null
        ? null
        : (series.get(joinKey(publisherId, seriesName)) ?? null);
    const edition =
      seriesId === null
        ? null
        : (editions.get(joinKey(seriesId, comicKey(source, key))) ?? null);
    return {
      source,
      publisherId,
      publisherKey,
      seriesId,
      seriesKey: joinKey(publisherKey, seriesName),
      edition,
    };
  });
}

/** The rows that would be the same comic as another one. */
export function findRepeated(places: Place[], catalog: Catalog) {
  const { key } = catalog;
  const errors: ImportErrorDto[] = [];
  const firstRows = new Map<string, ImportRow>();
  const titles = titlesInUse(places, catalog);
  for (const { source, seriesKey, edition } of places) {
    const { row, title, number } = source;
    const own = joinKey(seriesKey, comicKey(source, key));
    const first = firstRows.get(own);
    if (first) {
      const other = { row: first.row, title: first.title, number };
      errors.push({ row, code: 'EDITION_REPEATED', other });
      continue;
    }
    firstRows.set(own, source);
    const other = titles
      .get(joinKey(seriesKey, key(title)))
      ?.find((used) => (used.number === null) !== (number === null));
    if (!edition && other) {
      errors.push({ row, field: 'broj', code: 'NUMBER_MISMATCH', other });
    }
  }
  return errors;
}

/** The comics with each title in each series, first the ones from the catalog. */
function titlesInUse(places: Place[], { editions, key }: Catalog) {
  const seriesKeys = new Map(places.map((p) => [p.seriesId, p.seriesKey]));
  const saved = editions.map(({ seriesId, title, number }) => ({
    seriesKey: seriesKeys.get(seriesId) ?? '',
    comic: { title, number } as ImportOtherDto,
  }));
  const added = places.map(({ seriesKey, source: { row, title, number } }) => ({
    seriesKey,
    comic: { row, title, number },
  }));
  const titles = new Map<string, ImportOtherDto[]>();
  for (const { seriesKey, comic } of [...saved, ...added]) {
    const titleKey = joinKey(seriesKey, key(comic.title));
    const same = titles.get(titleKey);
    if (same) {
      same.push(comic);
    } else {
      titles.set(titleKey, [comic]);
    }
  }
  return titles;
}
