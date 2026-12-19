import { expect, test } from '@playwright/test';
import { countOf, EDITION, ISSUE, SERIES } from '../src/lib/plural';

test('rule 11: the noun agrees with the number', () => {
  const counts = [0, 1, 2, 4, 5, 11, 12, 21, 22, 25, 111];

  expect(counts.map((count) => countOf(count, ISSUE))).toEqual([
    '0 brojeva',
    '1 broj',
    '2 broja',
    '4 broja',
    '5 brojeva',
    '11 brojeva',
    '12 brojeva',
    '21 broj',
    '22 broja',
    '25 brojeva',
    '111 brojeva',
  ]);
  expect([1, 2, 5].map((count) => countOf(count, SERIES))).toEqual([
    '1 serijal',
    '2 serijala',
    '5 serijala',
  ]);
  expect([1, 2, 5].map((count) => countOf(count, EDITION))).toEqual([
    '1 izdanje',
    '2 izdanja',
    '5 izdanja',
  ]);
});
