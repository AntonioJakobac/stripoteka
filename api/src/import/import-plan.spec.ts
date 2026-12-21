import { Catalog, CatalogEdition } from './import-places.js';
import { makePlan } from './import-plan.js';
import { ImportRow } from './import-row.js';

const WRITER = { name: 'Vesna Murat', role: 'WRITER' } as const;
const ARTIST = { name: 'Damir Lukin', role: 'ARTIST' } as const;

const edition = (more: Partial<CatalogEdition>): CatalogEdition => ({
  id: 100,
  seriesId: 10,
  title: 'Svetionik koji ne spava',
  number: 12,
  year: 2024,
  pageCount: 96,
  authors: [WRITER],
  work: { id: 1000, title: 'Svetionik koji ne spava' },
  ...more,
});

/** Plavi vagon publishes Kapetan Bura, with issue 12 and a special issue without a number. */
const catalog = (more: Partial<Catalog> = {}): Catalog => ({
  publishers: [{ id: 1, name: 'Plavi vagon' }],
  series: [{ id: 10, name: 'Kapetan Bura', publisherId: 1 }],
  authors: [
    { id: 50, name: 'Vesna Murat' },
    { id: 51, name: 'Damir Lukin' },
  ],
  editions: [
    edition({}),
    edition({
      id: 101,
      title: 'Zimski specijal',
      number: null,
      work: { id: 1001, title: 'Zimski specijal' },
    }),
  ],
  works: [
    {
      id: 1000,
      title: 'Svetionik koji ne spava',
      edition: {
        seriesName: 'Kapetan Bura',
        number: 12,
        title: 'Svetionik koji ne spava',
      },
    },
  ],
  key: (name) => name.toLowerCase(),
  ...more,
});

let lastRow = 1;
const row = (more: Partial<ImportRow>): ImportRow => ({
  row: (lastRow += 1),
  publisher: 'Plavi vagon',
  series: 'Kapetan Bura',
  title: 'Ostrvo bez senke',
  number: 13,
  year: null,
  pageCount: null,
  authors: [],
  work: null,
  ...more,
});

const plan = (
  rows: ImportRow[],
  saved = catalog(),
  wrongWorks: number[] = [],
) => makePlan(rows, saved, new Set(wrongWorks));

const shownOf = (rows: ImportRow[], saved?: Catalog) =>
  plan(rows, saved).rows.map(({ shown }) => shown);

describe('makePlan', () => {
  beforeEach(() => {
    lastRow = 1;
  });

  describe('names', () => {
    it('rule 11: finds publishers, series and authors in any case of letters', () => {
      const { preview, rows } = plan([
        row({
          publisher: 'PLAVI VAGON',
          series: 'kapetan bura',
          authors: [{ name: 'vesna murat', role: 'WRITER' }],
        }),
      ]);
      expect(rows[0]).toMatchObject({ publisherId: 1, seriesId: 10 });
      expect(preview).toMatchObject({
        publishers: [],
        series: [],
        authors: [],
      });
    });

    it('rule 11: adds each new name once, as its first row writes it', () => {
      const ana = { name: 'Ana Ras', role: 'COLORIST' } as const;
      const { preview, rows } = plan([
        row({
          publisher: 'Crni mačak',
          series: 'Noćna straža',
          authors: [ana],
        }),
        row({
          publisher: 'CRNI MAČAK',
          series: 'noćna straža',
          number: 14,
          authors: [{ name: 'ANA RAS', role: 'ARTIST' }],
        }),
      ]);
      expect(
        rows.map(({ publisherId, seriesId }) => [publisherId, seriesId]),
      ).toEqual([
        [null, null],
        [null, null],
      ]);
      expect(preview).toMatchObject({
        publishers: [{ name: 'Crni mačak', similarTo: null }],
        series: [
          {
            name: 'Noćna straža',
            publisherName: 'Crni mačak',
            similarTo: null,
            similarPublisherName: null,
          },
        ],
        authors: [{ name: 'Ana Ras', similarTo: null }],
      });
    });

    it('rule 11: accents make a new name, which the preview shows as alike', () => {
      const { preview } = plan([
        row({
          publisher: 'Plavi vagón',
          series: 'Kapetan Búra',
          authors: [{ name: 'Vesna Murát', role: 'WRITER' }],
        }),
      ]);
      expect(preview).toMatchObject({
        publishers: [{ name: 'Plavi vagón', similarTo: 'Plavi vagon' }],
        series: [
          {
            name: 'Kapetan Búra',
            publisherName: 'Plavi vagón',
            similarTo: 'Kapetan Bura',
            similarPublisherName: 'Plavi vagon',
          },
        ],
        authors: [{ name: 'Vesna Murát', similarTo: 'Vesna Murat' }],
      });
    });

    it('rule 11: a series is looked for only within its publisher', () => {
      const { preview, rows } = plan([
        row({ publisher: 'Crni mačak', series: 'Kapetan Bura' }),
      ]);
      expect(rows[0].seriesId).toBeNull();
      expect(preview.series).toEqual([
        expect.objectContaining({
          name: 'Kapetan Bura',
          similarTo: 'Kapetan Bura',
        }),
      ]);
    });
  });

  describe('which comic', () => {
    it('rule 12: knows a comic by its series and number, whatever its title', () => {
      const [shown] = shownOf([
        row({ number: 12, title: 'Svetionik koji spava' }),
      ]);
      expect(shown).toMatchObject({ kind: 'CHANGED' });
    });

    it('rule 12: a comic without a number is known by its title', () => {
      const shown = shownOf([
        row({ number: null, title: 'ZIMSKI SPECIJAL' }),
        row({ number: null, title: 'Letnji specijal' }),
      ]);
      expect(shown.map(({ kind }) => kind)).toEqual(['CHANGED', 'NEW']);
    });

    it('rule 12: refuses the same comic twice in the file', () => {
      const { errors } = plan([
        row({ number: 13, title: 'Ostrvo bez senke' }),
        row({ number: 13, title: 'Drugo ostrvo' }),
        row({ number: null, title: 'Letnji specijal' }),
        row({ number: null, title: 'letnji specijal' }),
        row({ number: 12 }),
        row({ number: 12 }),
      ]);
      expect(errors).toEqual([
        {
          row: 3,
          code: 'EDITION_REPEATED',
          other: { row: 2, title: 'Ostrvo bez senke', number: 13 },
        },
        {
          row: 5,
          code: 'EDITION_REPEATED',
          other: { row: 4, title: 'Letnji specijal', number: null },
        },
        {
          row: 7,
          code: 'EDITION_REPEATED',
          other: { row: 6, title: 'Ostrvo bez senke', number: 12 },
        },
      ]);
    });

    it('rule 12: a new comic may not share its title with one that differs in having a number', () => {
      const { errors } = plan([
        row({ number: null, title: 'svetionik koji ne spava' }),
        row({ number: 40, title: 'Zimski specijal' }),
        row({ number: 41, title: 'Prolećni specijal' }),
        row({ number: null, title: 'Prolećni specijal' }),
      ]);
      expect(errors).toEqual([
        {
          row: 2,
          field: 'broj',
          code: 'NUMBER_MISMATCH',
          other: { title: 'Svetionik koji ne spava', number: 12 },
        },
        {
          row: 3,
          field: 'broj',
          code: 'NUMBER_MISMATCH',
          other: { title: 'Zimski specijal', number: null },
        },
        {
          row: 4,
          field: 'broj',
          code: 'NUMBER_MISMATCH',
          other: { row: 5, title: 'Prolećni specijal', number: null },
        },
        {
          row: 5,
          field: 'broj',
          code: 'NUMBER_MISMATCH',
          other: { row: 4, title: 'Prolećni specijal', number: 41 },
        },
      ]);
    });

    it('rule 12: the same title with numbers on both sides is fine', () => {
      expect(
        plan([row({ number: 40, title: 'Svetionik koji ne spava' })]).errors,
      ).toEqual([]);
    });
  });

  describe('changes', () => {
    it('rule 13: an empty cell keeps the value that the comic has', () => {
      const [shown] = shownOf([
        row({ number: 12, title: 'Svetionik koji ne spava' }),
      ]);
      expect(shown).toMatchObject({
        kind: 'UNCHANGED',
        year: 2024,
        pageCount: 96,
        authors: 'Vesna Murat:scenario',
        changes: [],
      });
    });

    it('rule 13: shows old and new values; authors from the file replace all', () => {
      const { rows, preview } = plan([
        row({
          number: 12,
          title: 'Svetionik koji spava',
          year: 2025,
          pageCount: 96,
          authors: [ARTIST],
        }),
      ]);
      expect(rows[0].authors).toEqual([ARTIST]);
      expect(preview.rows[0].changes).toEqual([
        {
          field: 'title',
          old: 'Svetionik koji ne spava',
          new: 'Svetionik koji spava',
        },
        { field: 'year', old: '2024', new: '2025' },
        {
          field: 'authors',
          old: 'Vesna Murat:scenario',
          new: 'Damir Lukin:crtež',
        },
      ]);
    });

    it('rule 13: the same authors in another order and case are no change', () => {
      const saved = catalog({
        editions: [edition({ authors: [WRITER, ARTIST] })],
      });
      const [shown] = shownOf(
        [
          row({
            number: 12,
            title: 'Svetionik koji ne spava',
            authors: [{ name: 'damir lukin', role: 'ARTIST' }, WRITER],
          }),
        ],
        saved,
      );
      expect(shown.kind).toBe('UNCHANGED');
    });

    it('rule 13: a value that was empty is shown as null', () => {
      const saved = catalog({
        editions: [edition({ year: null, authors: [] })],
      });
      const [shown] = shownOf(
        [
          row({
            number: 12,
            title: 'Svetionik koji ne spava',
            year: 2024,
            authors: [WRITER],
          }),
        ],
        saved,
      );
      expect(shown.changes).toEqual([
        { field: 'year', old: null, new: '2024' },
        { field: 'authors', old: null, new: 'Vesna Murat:scenario' },
      ]);
    });
  });

  describe('works', () => {
    it('rule 16: a blank story gives a new comic its own story', () => {
      const { rows } = plan([row({ title: 'Ostrvo bez senke' })]);
      expect(rows[0]).toMatchObject({
        work: { row: 2, title: 'Ostrvo bez senke' },
        shown: { work: null },
      });
    });

    it('rules 17 and 18: links to the one story in the catalog', () => {
      const { rows } = plan([
        row({ number: 40, work: 'SVETIONIK koji ne spava' }),
      ]);
      expect(rows[0].work).toEqual({ id: 1000 });
      expect(rows[0].shown.work).toEqual({
        kind: 'SAME_AS_EDITION',
        title: 'Svetionik koji ne spava',
        row: null,
        edition: {
          seriesName: 'Kapetan Bura',
          number: 12,
          title: 'Svetionik koji ne spava',
        },
      });
    });

    it('rules 17 and 18: links to a new story from the file, whatever the order of rows', () => {
      const { rows } = plan([
        row({
          number: 40,
          title: 'Ostrvo, drugo izdanje',
          work: 'ostrvo bez senke',
        }),
        row({ number: 13, title: 'Ostrvo bez senke' }),
      ]);
      expect(rows.map(({ work }) => work)).toEqual([
        { row: 3, title: 'Ostrvo bez senke' },
        { row: 3, title: 'Ostrvo bez senke' },
      ]);
      expect(rows[0].shown.work).toMatchObject({ kind: 'SAME_AS_ROW', row: 3 });
    });

    it('rules 17 and 18: rows that name a story nobody has share one new story', () => {
      const { rows } = plan([
        row({ number: 40, work: 'Vetar sa severa' }),
        row({ number: 41, work: 'VETAR sa severa' }),
      ]);
      expect(rows.map(({ work }) => work)).toEqual([
        { row: 2, title: 'Vetar sa severa' },
        { row: 2, title: 'Vetar sa severa' },
      ]);
      expect(rows.map(({ shown }) => shown.work)).toEqual([
        { kind: 'NEW', title: 'Vetar sa severa', row: null, edition: null },
        {
          kind: 'SAME_AS_ROW',
          title: 'Vetar sa severa',
          row: 2,
          edition: null,
        },
      ]);
    });

    it('rule 17: refuses a story whose title more than one story has', () => {
      const { errors } = plan([
        row({ number: 13, title: 'Svetionik koji ne spava' }),
        row({ number: 40, work: 'Svetionik koji ne spava' }),
      ]);
      expect(errors).toEqual([
        { row: 3, field: 'delo', code: 'WORK_AMBIGUOUS' },
      ]);
    });

    it('rule 17: a row with a wrong story is left out of the choice', () => {
      const { errors } = plan(
        [
          row({ number: 13, title: 'Svetionik koji ne spava' }),
          row({ number: 40, work: 'Svetionik koji ne spava' }),
        ],
        catalog({ works: [] }),
        [2],
      );
      expect(errors).toEqual([]);
    });

    it('rule 19: a comic from the catalog keeps its story', () => {
      const shown = shownOf([
        row({
          number: 12,
          title: 'Svetionik koji ne spava',
          work: 'Drugo delo',
        }),
        row({
          number: null,
          title: 'Zimski specijal',
          work: 'zimski SPECIJAL',
        }),
      ]);
      expect(shown.map(({ work }) => work)).toEqual([
        {
          kind: 'KEPT',
          title: 'Svetionik koji ne spava',
          row: null,
          edition: null,
        },
        null,
      ]);
    });
  });

  describe('preview', () => {
    it('rules 20 and 21: counts the comics and lists only what has something to say', () => {
      const { preview } = plan([
        row({ number: 12, title: 'Svetionik koji ne spava' }),
        row({ number: null, title: 'Zimski specijal', work: 'Drugo delo' }),
        row({ number: 12 + 1 }),
        row({ number: null, title: 'Zimski specijal', year: 2023 }),
      ]);
      expect(preview).toMatchObject({ added: 1, changed: 1, unchanged: 2 });
    });

    it('rule 21: an unchanged comic is shown only with a note about its story', () => {
      const { preview } = plan([
        row({ number: 12, title: 'Svetionik koji ne spava' }),
        row({ number: null, title: 'Zimski specijal', work: 'Drugo delo' }),
        row({ number: 13 }),
      ]);
      expect(preview.rows.map(({ row: at }) => at)).toEqual([3, 4]);
    });

    it('rule 3: the fingerprint is the same for the same file and catalog only', () => {
      const rows = () => {
        lastRow = 1;
        return [
          row({ number: 12, title: 'Svetionik koji ne spava', year: 2025 }),
        ];
      };
      const first = plan(rows()).preview.fingerprint;
      expect(plan(rows()).preview.fingerprint).toBe(first);
      const moved = catalog({ editions: [edition({ year: 2023 })] });
      expect(plan(rows(), moved).preview.fingerprint).not.toBe(first);
      const renamed = catalog({ editions: [edition({ id: 999 })] });
      expect(plan(rows(), renamed).preview.fingerprint).not.toBe(first);
    });
  });
});
