import { ApiError, type Schemas } from '@/services/http/api-base';
import { authorTexts, errorTexts } from './error-texts';
import type { PlaceWords } from './import-texts';

export type ImportProblem = {
  row?: number;
  /** The name of the column in the file. */
  column?: string;
  text: string;
  /** Nothing after it was checked. */
  isWholeFile: boolean;
};

type ImportError = Schemas['ImportErrorDto'];

function textOf({ code, field, row, other }: ImportError, words: PlaceWords) {
  switch (code) {
    case 'COLUMN_MISSING':
      return `Fali kolona „${field}“.`;
    case 'COLUMN_UNKNOWN':
      return row === undefined
        ? `Nepoznata kolona „${field}“.`
        : `Nepoznato polje „${field}“.`;
    case 'COLUMN_REPEATED':
      return `Kolona „${field}“ postoji dva puta.`;
    case 'EDITION_REPEATED':
      return other && `Ovaj strip je već u ${words.inside} ${other.row}.`;
    case 'NUMBER_MISMATCH':
      return other && mismatchText(other, words);
    default: {
      const texts = field === 'autori' ? authorTexts : errorTexts;
      return Object.hasOwn(texts, code) ? texts[code] : undefined;
    }
  }
}

function mismatchText(
  { row, title, number }: Schemas['ImportOtherDto'],
  words: PlaceWords,
) {
  const inCatalog = number === null ? 'bez broja' : `sa brojem ${number}`;
  const where = row === undefined ? inCatalog : `u ${words.inside} ${row}`;
  return `U serijalu već postoji „${title}“ ${where}. Proveri broj ili unesi strip kroz formu.`;
}

/** What the server found wrong in the file. Undefined when it failed for another reason. */
export function importProblemsFrom(
  error: unknown,
  words: PlaceWords,
): ImportProblem[] | undefined {
  if (
    !(error instanceof ApiError) ||
    error.status !== 400 ||
    !Array.isArray(error.errors)
  ) {
    return undefined;
  }
  const problems = (error.errors as (ImportError | null)[]).flatMap((item) => {
    const text = item && textOf(item, words);
    return text
      ? {
          row: item.row,
          column: item.field,
          text,
          isWholeFile: item.row === undefined || item.code === 'FILE_BROKEN',
        }
      : [];
  });
  return problems.length > 0 && problems.length === error.errors.length
    ? problems
    : undefined;
}
