import { toSlug } from '@stripoteka/schemas';
import { createHash } from 'node:crypto';
import { Authors, writeAuthors } from './import-authors.js';
import {
  Catalog,
  CatalogEdition,
  findPlaces,
  findRepeated,
  joinKey,
  Place,
} from './import-places.js';
import { ImportRow } from './import-row.js';
import { chooseWorks, WorkChoice } from './import-works.js';
import {
  ImportChangeDto,
  ImportErrorDto,
  ImportNameDto,
  ImportPreviewDto,
  ImportRowDto,
  ImportSeriesDto,
  ImportWorkDto,
} from './import.dto.js';

export type PlannedRow = Place & {
  /** What the comic will have, with everything that the file leaves out. */
  authors: Authors;
  work: WorkChoice | null;
  shown: ImportRowDto;
};

/** `wrongWorks` are the rows with an error in the name of their story. */
export function makePlan(
  rows: ImportRow[],
  catalog: Catalog,
  wrongWorks: Set<number>,
) {
  const places = findPlaces(rows, catalog);
  const works = chooseWorks(places, catalog, wrongWorks);
  const errors: ImportErrorDto[] = [
    ...findRepeated(places, catalog),
    ...works.errors,
  ];
  const planned = places.map((place): PlannedRow => {
    const { source, edition } = place;
    const authors =
      source.authors.length > 0 ? source.authors : (edition?.authors ?? []);
    const { work, shown } = works.decide(place);
    return {
      ...place,
      authors,
      work,
      shown: showRow(place, authors, shown, catalog.key),
    };
  });
  return { errors, rows: planned, preview: showPlan(planned, catalog) };
}

function showRow(
  { source, edition }: Place,
  authors: Authors,
  work: ImportWorkDto | null,
  key: Catalog['key'],
): ImportRowDto {
  const changes = edition ? changesOf(source, edition, key) : [];
  const { row, publisher, series, title, number, year, pageCount } = source;
  return {
    row,
    kind: !edition ? 'NEW' : changes.length > 0 ? 'CHANGED' : 'UNCHANGED',
    publisherName: publisher,
    seriesName: series,
    title,
    number,
    year: year ?? edition?.year ?? null,
    pageCount: pageCount ?? edition?.pageCount ?? null,
    authors: writeAuthors(authors),
    changes,
    work,
  };
}

function changesOf(
  source: ImportRow,
  edition: CatalogEdition,
  key: Catalog['key'],
) {
  const changes: ImportChangeDto[] = [];
  for (const field of ['title', 'year', 'pageCount'] as const) {
    const [before, after] = [edition[field], source[field]];
    if (after !== null && after !== before) {
      const old = before === null ? null : String(before);
      changes.push({ field, old, new: String(after) });
    }
  }
  // The order of authors is not saved, so it cannot be a change either.
  const keysOf = (authors: Authors) =>
    new Set(authors.map(({ name, role }) => joinKey(role, key(name))));
  const [before, after] = [keysOf(edition.authors), keysOf(source.authors)];
  const isSame =
    before.size === after.size && [...after].every((one) => before.has(one));
  if (after.size > 0 && !isSame) {
    changes.push({
      field: 'authors',
      old: writeAuthors(edition.authors) || null,
      new: writeAuthors(source.authors),
    });
  }
  return changes;
}

function showPlan(rows: PlannedRow[], catalog: Catalog): ImportPreviewDto {
  const count = (wanted: ImportRowDto['kind']) =>
    rows.filter(({ shown }) => shown.kind === wanted).length;
  return {
    fingerprint: fingerprintOf(rows),
    added: count('NEW'),
    changed: count('CHANGED'),
    unchanged: count('UNCHANGED'),
    ...newNames(rows, catalog),
    rows: rows
      .map(({ shown }) => shown)
      .filter(({ kind, work }) => kind !== 'UNCHANGED' || work !== null),
  };
}

/** Different whenever something that was shown, or that decides what is saved, is different. */
const fingerprintOf = (rows: PlannedRow[]) =>
  createHash('sha256').update(JSON.stringify(rows)).digest('hex');

/** What the file adds besides comics, each once, as the first row writes it. */
function newNames(rows: PlannedRow[], catalog: Catalog) {
  const { key } = catalog;
  const publisherSlugs = bySlug(catalog.publishers);
  const seriesSlugs = bySlug(catalog.series);
  const authorSlugs = bySlug(catalog.authors);
  const publisherNames = new Map(
    catalog.publishers.map(({ id, name }) => [id, name]),
  );
  const known = new Set(catalog.authors.map(({ name }) => key(name)));

  const publishers = new Map<string, ImportNameDto>();
  const series = new Map<string, ImportSeriesDto>();
  const authors = new Map<string, ImportNameDto>();
  for (const { source, publisherKey, seriesKey, ...ids } of rows) {
    const publisherName = source.publisher;
    if (ids.publisherId === null && !publishers.has(publisherKey)) {
      const similar = publisherSlugs.get(toSlug(publisherName));
      const similarTo = similar?.name ?? null;
      publishers.set(publisherKey, { name: publisherName, similarTo });
    }
    if (ids.seriesId === null && !series.has(seriesKey)) {
      const similar = seriesSlugs.get(toSlug(source.series));
      series.set(seriesKey, {
        name: source.series,
        publisherName,
        similarTo: similar?.name ?? null,
        similarPublisherName:
          (similar && publisherNames.get(similar.publisherId)) ?? null,
      });
    }
    for (const { name } of source.authors) {
      if (!known.has(key(name)) && !authors.has(key(name))) {
        const similarTo = authorSlugs.get(toSlug(name))?.name ?? null;
        authors.set(key(name), { name, similarTo });
      }
    }
  }
  return {
    publishers: [...publishers.values()],
    series: [...series.values()],
    authors: [...authors.values()],
  };
}

/** Without the names that have no letters or digits; those are not alike. */
const bySlug = <T extends { name: string }>(items: T[]) =>
  new Map(
    items
      .map((item) => [toSlug(item.name), item] as const)
      .filter(([slug]) => slug !== ''),
  );
