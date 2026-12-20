import { z } from 'zod';
import { toSlug } from './slug.js';

const MAX_ID = 2 ** 31 - 1;

/** Control characters count as spaces, because PostgreSQL cannot store all of them. */
const tidyLine = (text: string) =>
  text
    .normalize()
    .replace(/[\s\p{Cc}]+/gu, ' ')
    .trim();

const tidyParagraphs = (text: string) =>
  text
    .normalize()
    .replace(/\r\n?/g, '\n')
    .replace(/[^\S\n]+|(?:(?!\n)\p{Cc})+/gu, ' ')
    .replace(/ {2,}/g, ' ')
    .trim();

const isLatin = (text: string) =>
  !/(?![\p{Script=Latin}\p{Script=Common}])\p{L}/u.test(text);

const isWebsite = (text: string) =>
  /^https?:\/\/[^\s/]/i.test(text) &&
  z.url({ hostname: z.regexes.domain }).safeParse(text).success;

/** The first broken rule ends the check, so a field never gets two errors. */
const line = (max: number, code: string) =>
  z
    .string(code)
    .overwrite(tidyLine)
    .pipe(
      z
        .string()
        .min(1, { error: code, abort: true })
        .max(max, { error: code, abort: true })
        .refine(isLatin, { error: 'LATIN_ONLY', abort: true }),
    );

/** A line that a page address is made from. */
const addressLine = (max: number, code: string) =>
  line(max, code).refine((text) => toSlug(text) !== '', 'NO_LETTERS');

/** A missing or empty field means that there is no such information. */
const optional = (
  tidy: (text: string) => string,
  max: number,
  code: string,
  isValid: (text: string) => boolean = () => true,
) =>
  z
    .string(code)
    .nullish()
    .transform((text) => tidy(text ?? '') || null)
    .refine((text) => text === null || text.length <= max, {
      error: code,
      abort: true,
    })
    .refine((text) => text === null || isLatin(text), {
      error: 'LATIN_ONLY',
      abort: true,
    })
    .refine((text) => text === null || isValid(text), code);

const description = optional(tidyParagraphs, 2000, 'DESCRIPTION_LENGTH');

const requiredId = (code: string) =>
  z
    .number(code)
    .refine((id) => Number.isInteger(id) && id >= 1 && id <= MAX_ID, code);

/** Each error message is the code from the table in docs/specs/admin-unos.md. */
export const publisherSchema = z.object({
  name: addressLine(100, 'NAME_LENGTH'),
  website: optional(tidyLine, 300, 'WEBSITE_INVALID', isWebsite),
  description,
});

export const seriesSchema = z.object({
  name: addressLine(100, 'NAME_LENGTH'),
  publisherId: requiredId('PUBLISHER_REQUIRED'),
  altNames: z
    .array(z.string('ALT_NAMES'), 'ALT_NAMES')
    .nullish()
    .transform((names) =>
      (names ?? []).map(tidyLine).filter((name) => name !== ''),
    )
    .refine(
      (names) =>
        names.length <= 10 && names.every(({ length }) => length <= 100),
      { error: 'ALT_NAMES', abort: true },
    )
    .refine((names) => names.every(isLatin), 'LATIN_ONLY'),
  description,
  finished: z
    .boolean('FINISHED_INVALID')
    .nullish()
    .transform((finished) => finished ?? false),
});

export const authorSchema = z.object({ name: line(100, 'NAME_LENGTH') });

export type PublisherForm = z.output<typeof publisherSchema>;
export type SeriesForm = z.output<typeof seriesSchema>;
export type AuthorForm = z.output<typeof authorSchema>;
