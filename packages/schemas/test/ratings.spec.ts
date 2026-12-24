import { describe, expect, it } from 'vitest';
import { ratingSchema, reviewSchema } from '../src/index.js';

const codes = (result: { error?: { issues: { message: string }[] } }) =>
  result.error?.issues.map(({ message }) => message);
const tidy = (review: string) => reviewSchema.parse({ review }).review;

describe('ratingSchema', () => {
  it.each([1, 2, 3, 4, 5])('rule 1: accepts %d', (value) => {
    expect(ratingSchema.parse({ value })).toEqual({ value });
  });

  it.each([0, 6, -1, 4.5, NaN, Infinity, '4', null, undefined, [4]])(
    'rule 1: refuses %j',
    (value) => {
      expect(codes(ratingSchema.safeParse({ value }))).toEqual([
        'RATING_RANGE',
      ]);
    },
  );
});

describe('reviewSchema', () => {
  it.each([
    ['spaces and empty lines around', ' \n\n Dobro. \n \n', 'Dobro.'],
    ['one new line', 'Prvi\nDrugi', 'Prvi\nDrugi'],
    ['many empty lines', 'Prvi\n\n\n\nDrugi', 'Prvi\n\nDrugi'],
    ['lines with only spaces', 'Prvi\n  \n\t\nDrugi', 'Prvi\n\nDrugi'],
    ['new lines of Windows', 'Prvi\r\n\r\n\r\nDrugi', 'Prvi\n\nDrugi'],
    ['control characters', 'Prvi\0drugi\u0007treći', 'Prvi drugi treći'],
    ['half of a character', 'Kraj\uD83D', 'Kraj\uFFFD'],
    ['any script, and HTML', 'Одлично <b>漫画</b>', 'Одлично <b>漫画</b>'],
  ])('rule 6: tidies %s, once', (_, review, expected) => {
    expect(tidy(review)).toBe(expected);
    expect(tidy(expected)).toBe(expected);
  });

  it('rule 6: counts characters after tidying, and an emoji as one', () => {
    expect(tidy(` ${'😀'.repeat(1000)} `)).toBe('😀'.repeat(1000));
    expect(
      codes(reviewSchema.safeParse({ review: '😀'.repeat(1001) })),
    ).toEqual(['REVIEW_LENGTH']);
  });

  it.each(['', ' \n\t ', '\0', '\u200B\u200D', '\uFE0F', '\u2800', 5, null])(
    'rule 6: refuses %j, where nothing is visible',
    (review) => {
      expect(codes(reviewSchema.safeParse({ review }))).toEqual([
        'REVIEW_LENGTH',
      ]);
    },
  );
});
