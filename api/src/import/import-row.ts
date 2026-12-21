import { newEditionSchema } from '@stripoteka/schemas';
import { Authors, readAuthors } from './import-authors.js';
import { Cells, Column, ImportRecord } from './import-file.js';
import { ImportErrorDto } from './import.dto.js';

/** One comic from the file. Null and an empty list mean that the file says nothing. */
export type ImportRow = {
  row: number;
  publisher: string;
  series: string;
  title: string;
  number: number | null;
  year: number | null;
  pageCount: number | null;
  authors: Authors;
  work: string | null;
};

/** Which column holds a field of the form, by the start of its path. */
const COLUMN_OF: [path: string, column: Column][] = [
  ['title', 'naslov'],
  ['series.publisher', 'izdavac'],
  ['series', 'serijal'],
  ['number', 'broj'],
  ['year', 'godina'],
  ['pageCount', 'strana'],
  ['authors', 'autori'],
  ['work', 'delo'],
];

/** A row is still compared with the others when only these are wrong. */
const NOT_IN_KEY: Column[] = ['godina', 'strana', 'autori', 'delo'];

const numberIn = (cell = '') => {
  const text = cell.trim();
  if (text === '') {
    return null;
  }
  return /^[0-9]+$/.test(text) ? Number(text) : NaN;
};

/** Checks a row by the rules of the form for a comic. */
function check(row: number, cells: Cells) {
  const authors = readAuthors(cells.autori ?? '');
  const result = newEditionSchema.safeParse({
    title: cells.naslov ?? '',
    series: {
      kind: 'new',
      name: cells.serijal ?? '',
      publisher: { kind: 'new', name: cells.izdavac ?? '' },
    },
    number: numberIn(cells.broj),
    year: numberIn(cells.godina),
    pageCount: numberIn(cells.strana),
    authors,
    work: { kind: 'new', title: cells.delo },
  });
  const errors: ImportErrorDto[] = (result.error?.issues ?? []).map(
    ({ path, message }) => {
      const field = path.join('.');
      const column = COLUMN_OF.find(([start]) => field.startsWith(start))?.[1];
      return { row, field: column, code: message };
    },
  );
  if (!authors) {
    errors.push({ row, field: 'autori', code: 'AUTHOR_FORMAT' });
  }
  return { form: result.data, errors };
}

/** The row is missing when it is not even clear which comic it is about. */
export function readRow({ row, cells }: ImportRecord): {
  row?: ImportRow;
  errors: ImportErrorDto[];
} {
  const { form: whole, errors } = check(row, cells);
  const wrong = NOT_IN_KEY.filter((column) =>
    errors.some(({ field }) => field === column),
  );
  const cleared = Object.fromEntries(wrong.map((column) => [column, '']));
  const form = whole ?? check(row, { ...cells, ...cleared }).form;
  if (form?.series.kind !== 'new' || form.series.publisher.kind !== 'new') {
    return { errors };
  }
  const { title, number, year, pageCount, authors, series, work } = form;
  return {
    errors,
    row: {
      row,
      publisher: form.series.publisher.name,
      series: series.kind === 'new' ? series.name : '',
      title,
      number,
      year,
      pageCount,
      authors,
      work: work.kind === 'new' ? work.title : null,
    },
  };
}
