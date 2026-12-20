import { describe, expect, test } from 'vitest';
import {
  authorSchema,
  editionSchema,
  newEditionSchema,
  publisherSchema,
  seriesSchema,
} from '../src/index.js';

type Schema =
  | typeof publisherSchema
  | typeof seriesSchema
  | typeof authorSchema
  | typeof newEditionSchema
  | typeof editionSchema;

/** Every error as "field: CODE", so a second error on a field is seen too. */
const errorsOf = (schema: Schema, input: unknown) =>
  (schema.safeParse(input).error?.issues ?? []).map(
    (issue) => `${issue.path.join('.')}: ${issue.message}`,
  );

const publisher = (change: object) => ({ name: 'Bura', ...change });
const series = (change: object) => ({
  name: 'Bura',
  publisherId: 1,
  ...change,
});

describe('names', () => {
  test.each([
    ['1 character', 'A', 'A'],
    ['100 characters', 'a'.repeat(100), 'a'.repeat(100)],
    ['100 after tidying', `  ${'a'.repeat(100)} `, 'a'.repeat(100)],
    ['spaces and new lines', ' Crni \n\t  potok ', 'Crni potok'],
    ['foreign Latin letters', 'Élan Øl Ößß', 'Élan Øl Ößß'],
    ['digits and signs', '№ 1: „A“ – 50% ™ 📚', '№ 1: „A“ – 50% ™ 📚'],
    ['a NUL character', 'A\0B', 'A B'],
    ['letter + mark pairs', 's\u030c', 'š'],
  ])('rules 6 and 7: accept and tidy %s', (_, name, expected) => {
    expect(authorSchema.parse({ name }).name).toBe(expected);
    expect(publisherSchema.parse({ name }).name).toBe(expected);
  });

  test.each([
    ['missing', undefined, 'NAME_LENGTH'],
    ['not text', 5, 'NAME_LENGTH'],
    ['a list', ['Bura'], 'NAME_LENGTH'],
    ['only spaces', '  ', 'NAME_LENGTH'],
    ['101 characters', 'a'.repeat(101), 'NAME_LENGTH'],
    ['Cyrillic', 'Бура', 'LATIN_ONLY'],
    ['one Cyrillic letter', 'Burа', 'LATIN_ONLY'],
    ['Greek', 'Bura Ω', 'LATIN_ONLY'],
    ['Japanese', '漫画', 'LATIN_ONLY'],
  ])('rules 7 and 8: refuse %s, with one error', (_, name, code) => {
    for (const schema of [authorSchema, publisherSchema]) {
      expect(errorsOf(schema, { name })).toEqual([`name: ${code}`]);
    }
    expect(errorsOf(seriesSchema, series({ name }))).toEqual([`name: ${code}`]);
  });

  test('rule 24: only an author may have no letter and no digit', () => {
    const name = '?!';

    expect(errorsOf(publisherSchema, { name })).toEqual(['name: NO_LETTERS']);
    expect(errorsOf(seriesSchema, series({ name }))).toEqual([
      'name: NO_LETTERS',
    ]);
    expect(errorsOf(authorSchema, { name })).toEqual([]);
  });
});

describe('optional fields', () => {
  test.each([undefined, null, '', '  \n '])(
    'rule 6: %j means there is nothing',
    (empty) => {
      const form = { website: empty, description: empty };

      expect(publisherSchema.parse(publisher(form))).toEqual({
        name: 'Bura',
        website: null,
        description: null,
      });
    },
  );

  test('rule 6: a description keeps its new lines', () => {
    const description = '  Prvi   red. \r\n\r\nDrugi\tred\0.\n ';

    expect(publisherSchema.parse(publisher({ description })).description).toBe(
      'Prvi red. \n\nDrugi red .',
    );
  });

  test('rule 6: a control character does not take the new lines after it', () => {
    const description = 'Prvi\u0001\n\nDrugi';

    expect(publisherSchema.parse(publisher({ description })).description).toBe(
      'Prvi \n\nDrugi',
    );
  });

  test.each([
    ['2001 characters', 'a'.repeat(2001), 'DESCRIPTION_LENGTH'],
    ['not text', 1, 'DESCRIPTION_LENGTH'],
    ['Cyrillic', 'Опис', 'LATIN_ONLY'],
  ])('refuses a description: %s', (_, description, code) => {
    const error = [`description: ${code}`];
    expect(errorsOf(publisherSchema, publisher({ description }))).toEqual(
      error,
    );
    expect(errorsOf(seriesSchema, series({ description }))).toEqual(error);
  });

  test('accepts 2000 characters, measured after tidying', () => {
    const description = ` ${'a'.repeat(2000)}  `;
    expect(errorsOf(publisherSchema, publisher({ description }))).toEqual([]);
  });
});

describe('website', () => {
  const websiteOfLength = (length: number) =>
    'https://primer.rs/'.padEnd(length, 'a');

  test.each([
    'http://primer.rs',
    'https://www.primer.rs/stripovi?a=1#b',
    'HTTPS://PRIMER.RS',
    'https://žuti-primer.rs',
    websiteOfLength(300),
  ])('rule 22: accepts %s', (website) => {
    expect(publisherSchema.parse(publisher({ website })).website).toBe(website);
  });

  test.each([
    'http://',
    'javascript:alert(1)',
    'primer.rs',
    'ftp://primer.rs',
    'https:primer.rs',
    'https:///primer.rs',
    'https://primer',
    'https://prim er.rs',
    ' javascript://primer.rs/%0aalert(1)',
    websiteOfLength(301),
  ])('rule 22: refuses %s', (website) => {
    expect(errorsOf(publisherSchema, publisher({ website }))).toEqual([
      'website: WEBSITE_INVALID',
    ]);
  });
});

describe('series', () => {
  test('rule 6: fills in what is missing', () => {
    expect(seriesSchema.parse(series({}))).toEqual({
      name: 'Bura',
      publisherId: 1,
      altNames: [],
      description: null,
      finished: false,
    });
  });

  test.each([undefined, null, '1', 0, -1.5, 1.5, NaN, 2 ** 31])(
    'refuses the publisher %s',
    (publisherId) => {
      expect(errorsOf(seriesSchema, series({ publisherId }))).toEqual([
        'publisherId: PUBLISHER_REQUIRED',
      ]);
    },
  );

  test('tidies other names and skips empty ones', () => {
    const altNames = [' Storm   Captain ', '', '  ', ...Array(9).fill('A')];

    expect(seriesSchema.parse(series({ altNames })).altNames).toEqual([
      'Storm Captain',
      ...Array(9).fill('A'),
    ]);
  });

  test.each([
    ['11 names', Array(11).fill('A'), 'ALT_NAMES'],
    ['101 characters', ['a'.repeat(101)], 'ALT_NAMES'],
    ['text', 'Bura', 'ALT_NAMES'],
    ['Cyrillic', ['Bura', 'Бура'], 'LATIN_ONLY'],
  ])('refuses other names: %s, with one error', (_, altNames, code) => {
    expect(errorsOf(seriesSchema, series({ altNames }))).toEqual([
      `altNames: ${code}`,
    ]);
  });

  test('refuses another name that is not text', () => {
    expect(errorsOf(seriesSchema, series({ altNames: ['Bura', 2] }))).toEqual([
      'altNames.1: ALT_NAMES',
    ]);
  });

  test('refuses "finished" that is not yes or no', () => {
    expect(errorsOf(seriesSchema, series({ finished: 'yes' }))).toEqual([
      'finished: FINISHED_INVALID',
    ]);
  });
});

describe('edition', () => {
  const edition = (change: object) => ({
    title: 'Oluja',
    series: { kind: 'existing', id: 1 },
    work: { kind: 'new' },
    ...change,
  });
  const errorsWith = (change: object) =>
    errorsOf(newEditionSchema, edition(change));
  const writer = (name: unknown, role: unknown = 'WRITER') => ({ name, role });

  test('rules 6, 10 and 13: only the title and the series are needed', () => {
    expect(newEditionSchema.parse(edition({}))).toEqual({
      title: 'Oluja',
      series: { kind: 'existing', id: 1 },
      number: null,
      year: null,
      pageCount: null,
      authors: [],
      work: { kind: 'new', title: null, year: null, description: null },
    });
  });

  test.each([
    ['number', 0, 9999, 'NUMBER_RANGE'],
    ['year', 1900, 2100, 'YEAR_RANGE'],
    ['pageCount', 1, 5000, 'PAGE_COUNT_RANGE'],
  ])('table "Polja": %s is whole, from %i to %i', (field, min, max, code) => {
    for (const value of [min, max, null]) {
      expect(errorsWith({ [field]: value })).toEqual([]);
    }
    for (const value of [min - 1, max + 1, min + 0.5, String(min), NaN]) {
      expect(errorsWith({ [field]: value })).toEqual([`${field}: ${code}`]);
    }
  });

  test.each([
    ['', 'TITLE_LENGTH'],
    ['a'.repeat(201), 'TITLE_LENGTH'],
    ['Олуја', 'LATIN_ONLY'],
    ['?!', 'NO_LETTERS'],
  ])('refuses the title "%s"', (title, code) => {
    expect(errorsWith({ title })).toEqual([`title: ${code}`]);
  });

  test('rule 11: a new series and a new publisher have their own errors', () => {
    const publisher = { kind: 'new', name: '?!' };
    const series = { kind: 'new', name: '', publisher };

    expect(errorsWith({ series })).toEqual([
      'series.name: NAME_LENGTH',
      'series.publisher.name: NO_LETTERS',
    ]);
  });

  test.each([
    [{ series: undefined }, 'series: SERIES_REQUIRED'],
    [{ series: { kind: 'existing' } }, 'series.id: SERIES_REQUIRED'],
    [
      { series: { kind: 'new', name: 'Bura' } },
      'series.publisher: PUBLISHER_REQUIRED',
    ],
    [{ work: null }, 'work: WORK_REQUIRED'],
    [{ work: { kind: 'existing' } }, 'work.id: WORK_REQUIRED'],
  ])('a choice is missing: %j', (change, error) => {
    expect(errorsWith(change)).toEqual([error]);
  });

  test('rule 17: only an existing edition has a current work, and it needs a title', () => {
    const work = { kind: 'current', id: 1, title: '' };

    expect(errorsWith({ work })).toEqual(['work.kind: WORK_REQUIRED']);
    expect(errorsOf(editionSchema, edition({ work }))).toEqual([
      'work.title: TITLE_LENGTH',
    ]);
    const unknown = { kind: 'current', title: 'Oluja' };
    expect(errorsOf(editionSchema, edition({ work: unknown }))).toEqual([
      'work.id: WORK_REQUIRED',
    ]);
  });

  test('rule 12: skips rows without a name, and one person may have more roles', () => {
    const authors = [
      writer(' Vesna   Murat '),
      writer(' ', null),
      writer('vesna murat', 'ARTIST'),
    ];

    expect(newEditionSchema.parse(edition({ authors })).authors).toEqual([
      writer('Vesna Murat'),
      writer('vesna murat', 'ARTIST'),
    ]);
  });

  test.each([
    [[writer(''), writer('Ana'), writer('ANA')], '2.name: AUTHOR_REPEATED'],
    [[writer(''), writer('Ana', null)], '1.role: ROLE_INVALID'],
    [[writer('Ana', 'EDITOR')], '0.role: ROLE_INVALID'],
    [[writer('a'.repeat(101))], '0.name: NAME_LENGTH'],
    [[writer('Ана')], '0.name: LATIN_ONLY'],
  ])('rule 12: says which author is wrong: %j', (authors, error) => {
    expect(errorsWith({ authors })).toEqual([`authors.${error}`]);
  });

  test('table "Polja": at most 20 authors, without counting empty rows', () => {
    const rows = (count: number) =>
      Array.from({ length: count }, (_, index) => writer(`Autor ${index}`));

    expect(errorsWith({ authors: [...rows(20), writer('')] })).toEqual([]);
    expect(errorsWith({ authors: rows(21) })).toEqual([
      'authors: AUTHORS_COUNT',
    ]);
  });
});
