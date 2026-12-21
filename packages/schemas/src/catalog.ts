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

export const AUTHOR_ROLES = ['WRITER', 'ARTIST', 'COLORIST'] as const;
const MAX_AUTHORS = 20;

const optionalNumber = (min: number, max: number, code: string) =>
  z
    .number(code)
    .nullish()
    .transform((value) => value ?? null)
    .refine(
      (value) =>
        value === null ||
        (Number.isInteger(value) && value >= min && value <= max),
      code,
    );

const year = optionalNumber(1900, 2100, 'YEAR_RANGE');

const existing = (code: string) =>
  z.object({ kind: z.literal('existing'), id: requiredId(code) });

const newPublisher = z.object({
  kind: z.literal('new'),
  name: addressLine(100, 'NAME_LENGTH'),
});

const newSeries = newPublisher.extend({
  publisher: z.discriminatedUnion(
    'kind',
    [existing('PUBLISHER_REQUIRED'), newPublisher],
    'PUBLISHER_REQUIRED',
  ),
});

/** An empty title means that the story is called like the edition. */
const newWork = z.object({
  kind: z.literal('new'),
  title: optional(tidyLine, 200, 'TITLE_LENGTH'),
  year,
  description,
});

/** The id says which story the form was showing, in case the edition has moved since. */
const currentWork = z.object({
  kind: z.literal('current'),
  id: requiredId('WORK_REQUIRED'),
  title: line(200, 'TITLE_LENGTH'),
  year,
  description,
});

const authors = z
  .array(
    z.object(
      {
        name: optional(tidyLine, 100, 'NAME_LENGTH'),
        role: z.enum(AUTHOR_ROLES, 'ROLE_INVALID').nullish(),
      },
      'NAME_LENGTH',
    ),
    'AUTHORS_COUNT',
  )
  .nullish()
  .transform((rows, context) => {
    const named: { name: string; role: (typeof AUTHOR_ROLES)[number] }[] = [];
    const seen = new Set<string>();
    const refuse = (message: string, ...path: (string | number)[]) =>
      context.addIssue({ code: 'custom', message, path });
    for (const [index, { name, role }] of (rows ?? []).entries()) {
      if (!name) {
        continue;
      }
      const key = `${role} ${name.toLowerCase()}`;
      if (!role) {
        refuse('ROLE_INVALID', index, 'role');
      } else if (seen.has(key)) {
        refuse('AUTHOR_REPEATED', index, 'name');
      } else {
        seen.add(key);
        named.push({ name, role });
      }
    }
    if (named.length > MAX_AUTHORS) {
      refuse('AUTHORS_COUNT');
    }
    return named;
  });

const editionFields = {
  title: addressLine(200, 'TITLE_LENGTH'),
  series: z.discriminatedUnion(
    'kind',
    [existing('SERIES_REQUIRED'), newSeries],
    'SERIES_REQUIRED',
  ),
  number: optionalNumber(0, 9999, 'NUMBER_RANGE'),
  year,
  pageCount: optionalNumber(1, 5000, 'PAGE_COUNT_RANGE'),
  authors,
};

export const newEditionSchema = z.object({
  ...editionFields,
  work: z.discriminatedUnion(
    'kind',
    [existing('WORK_REQUIRED'), newWork],
    'WORK_REQUIRED',
  ),
});

/** An edition that is already there can also keep its story and correct it. */
export const editionSchema = z.object({
  ...editionFields,
  work: z.discriminatedUnion(
    'kind',
    [existing('WORK_REQUIRED'), newWork, currentWork],
    'WORK_REQUIRED',
  ),
});

/**
 * The text fields sent with a cover; the image is a file, so it is checked apart.
 * Each error message is the code from the table in docs/specs/admin-korice.md.
 */
export const coverSchema = z.object({
  source: line(200, 'SOURCE_LENGTH'),
  // A form with a file sends only text, and any text would count as true.
  allowed: z
    .enum(['true', 'false'], 'ALLOWED_INVALID')
    .optional()
    .transform((allowed) => allowed === 'true'),
  /** The image that the form was showing, when no new one is sent. */
  name: z.string('IMAGE_REQUIRED').optional(),
});

export type CoverForm = z.output<typeof coverSchema>;
export type PublisherForm = z.output<typeof publisherSchema>;
export type SeriesForm = z.output<typeof seriesSchema>;
export type AuthorForm = z.output<typeof authorSchema>;
export type NewEditionForm = z.output<typeof newEditionSchema>;
export type EditionForm = z.output<typeof editionSchema>;
