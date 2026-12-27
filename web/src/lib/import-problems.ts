import type { useTranslations } from 'next-intl';
import type { useErrorTexts } from '@/hooks/use-error-texts';
import { ApiError, type Schemas } from '@/services/http/api-base';
import type { FilePlace, ImportTexts } from './import-texts';

export type ImportProblem = {
  row?: number;
  /** The name of the column in the file. */
  column?: string;
  text: string;
  /** Nothing after it was checked. */
  isWholeFile: boolean;
};

type ImportError = Schemas['ImportErrorDto'];

type Texts = {
  t: ImportTexts;
  problems: ReturnType<typeof useTranslations<'ImportProblems'>>;
  textOf: ReturnType<typeof useErrorTexts>['textOf'];
};

/** Undefined for a code that means nothing to the site. */
export function importProblemText(
  { code, field: column = '', row, other }: ImportError,
  place: FilePlace,
  { t, problems, textOf }: Texts,
) {
  switch (code) {
    case 'COLUMN_MISSING':
      return problems('columnMissing', { column });
    case 'COLUMN_UNKNOWN':
      return row === undefined
        ? problems('columnUnknown', { column })
        : problems('fieldUnknown', { column });
    case 'COLUMN_REPEATED':
      return problems('columnRepeated', { column });
    case 'EDITION_REPEATED':
      return other?.row === undefined
        ? undefined
        : t(`${place}.repeated`, { row: other.row });
    case 'NUMBER_MISMATCH':
      return other && mismatchText(other, place, { t, problems });
    default:
      return textOf(code, column === 'autori' ? 'author' : undefined);
  }
}

function mismatchText(
  { row, title, number }: Schemas['ImportOtherDto'],
  place: FilePlace,
  { t, problems }: Pick<Texts, 't' | 'problems'>,
) {
  if (row !== undefined) {
    return t(`${place}.mismatch`, { title, row });
  }
  return number === null
    ? problems('mismatchNoNumber', { title })
    : problems('mismatchNumber', { title, number });
}

/** What the server found wrong in the file. Undefined when it failed for another reason. */
export function importProblemsFrom(
  error: unknown,
  textOf: (item: ImportError) => string | undefined,
): ImportProblem[] | undefined {
  if (
    !(error instanceof ApiError) ||
    error.status !== 400 ||
    !Array.isArray(error.errors)
  ) {
    return undefined;
  }
  const problems = (error.errors as (ImportError | null)[]).flatMap((item) => {
    const text = item && textOf(item);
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
