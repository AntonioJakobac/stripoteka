import { z } from 'zod';

const MAX_REVIEW = 1000;

/** Tidying a tidy text changes nothing, so a stored review can be compared with a sent one. */
const tidyReview = (text: string) =>
  text
    // PostgreSQL cannot store half of a character.
    .replace(/\p{Cs}/gu, '\uFFFD')
    .normalize()
    .replace(/\r\n?/g, '\n')
    .replace(/(?!\n)\p{Cc}/gu, ' ')
    .replace(/\n(?:[^\S\n]*\n)+/g, '\n\n')
    .trim();

/** Some characters are neither spaces nor visible, like the zero-width space or the empty Braille cell. */
const hasVisible = (text: string) =>
  /[^\s\p{Cc}\p{Cf}\p{Default_Ignorable_Code_Point}\u2800]/u.test(text);

/** Each error message is the code from the table in docs/specs/ocene-i-utisci.md. */
export const ratingSchema = z.object({
  value: z
    .number('RATING_RANGE')
    .refine(
      (value) => Number.isInteger(value) && value >= 1 && value <= 5,
      'RATING_RANGE',
    ),
});

export const reviewSchema = z.object({
  review: z
    .string('REVIEW_LENGTH')
    .overwrite(tidyReview)
    // By characters, because length counts most emoji as two.
    .refine(
      (text) => hasVisible(text) && Array.from(text).length <= MAX_REVIEW,
      'REVIEW_LENGTH',
    ),
});

export type RatingForm = z.output<typeof ratingSchema>;
export type ReviewForm = z.output<typeof reviewSchema>;
