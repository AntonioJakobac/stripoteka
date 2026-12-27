import { expect, test } from '@playwright/test';
import { translate } from './messages';

const COUNTS = [0, 1, 2, 4, 5, 11, 12, 21, 22, 25, 111, 1000];

test('rule 8: the noun agrees with the number, which has no dot', () => {
  expect(
    COUNTS.map((count) => translate('SeriesCard.issueCount', { count })),
  ).toEqual([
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
    '1000 brojeva',
  ]);
  expect(
    [1, 2, 5].map((count) => translate('Publisher.seriesLabel', { count })),
  ).toEqual(['serijal', 'serijala', 'serijala']);
  expect(
    [1, 2, 5].map((count) => translate('Publisher.editionsLabel', { count })),
  ).toEqual(['izdanje', 'izdanja', 'izdanja']);
  expect(
    [1, 2, 5, 1000].map((count) => translate('Common.comicCount', { count })),
  ).toEqual(['1 strip', '2 stripa', '5 stripova', '1000 stripova']);
  expect(
    [1, 2, 5, 11, 21, 22, 1000].map((count) =>
      translate('Import.pageCount', { count }),
    ),
  ).toEqual([
    '1 strana',
    '2 strane',
    '5 strana',
    '11 strana',
    '21 strana',
    '22 strane',
    '1000 strana',
  ]);
});

test('rule 8: after „od“ the noun has another form', () => {
  expect(
    COUNTS.slice(1).map((total) =>
      translate('Series.ownedSome', { owned: 0, total }),
    ),
  ).toEqual([
    'Imaš 0 od 1 broja',
    'Imaš 0 od 2 broja',
    'Imaš 0 od 4 broja',
    'Imaš 0 od 5 brojeva',
    'Imaš 0 od 11 brojeva',
    'Imaš 0 od 12 brojeva',
    'Imaš 0 od 21 broja',
    'Imaš 0 od 22 broja',
    'Imaš 0 od 25 brojeva',
    'Imaš 0 od 111 brojeva',
    'Imaš 0 od 1000 brojeva',
  ]);
});

test('ratings, rule 10: the whole sentence agrees with the number', () => {
  const b = (text: string) => text;
  expect(
    [1, 2, 5, 11, 21, 348, 1000].map((count) =>
      translate.markup('Rating.summary', { average: 5, count, b }),
    ),
  ).toEqual([
    '5,0 od 5, ocenio 1 čitalac',
    '5,0 od 5, ocenila 2 čitaoca',
    '5,0 od 5, ocenilo 5 čitalaca',
    '5,0 od 5, ocenilo 11 čitalaca',
    '5,0 od 5, ocenio 21 čitalac',
    '5,0 od 5, ocenilo 348 čitalaca',
    '5,0 od 5, ocenilo 1000 čitalaca',
  ]);
});

test('rule 9: every month has its name', () => {
  const months = Array.from({ length: 12 }, (_, index) =>
    translate('Profile.memberSince', {
      month: `m${String(index + 1).padStart(2, '0')}`,
      year: '2026',
    }).replace('Na Stripoteci od ', ''),
  );
  expect(months).toEqual(
    'januara februara marta aprila maja juna jula avgusta septembra oktobra novembra decembra'
      .split(' ')
      .map((month) => `${month} 2026.`),
  );
});
