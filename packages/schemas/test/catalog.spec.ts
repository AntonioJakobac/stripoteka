import { describe, expect, test } from 'vitest';
import { authorSchema, publisherSchema, seriesSchema } from '../src/index.js';

type Schema =
  typeof publisherSchema | typeof seriesSchema | typeof authorSchema;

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
