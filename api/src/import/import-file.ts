import { HttpStatus } from '@nestjs/common';
import { CsvError, parse } from 'csv-parse/sync';
import { apiError } from '../common/api-error.js';
import { ImportErrorDto } from './import.dto.js';

const COLUMNS = [
  'izdavac',
  'serijal',
  'naslov',
  'broj',
  'godina',
  'strana',
  'autori',
  'delo',
] as const;
const MAX_ROWS = 1000;

export type Column = (typeof COLUMNS)[number];
export type Cells = Partial<Record<Column, string>>;
export type ImportRecord = { row: number; cells: Cells };

const REQUIRED: Column[] = ['izdavac', 'serijal', 'naslov'];

export const refuseFile = (errors: ImportErrorDto[]) =>
  apiError(HttpStatus.BAD_REQUEST, errors);

const broken = (row?: number) => refuseFile([{ row, code: 'FILE_BROKEN' }]);
const tooManyRows = () => refuseFile([{ code: 'TOO_MANY_ROWS' }]);
const isBlank = (cell: string) => cell.trim() === '';

const columnOf = (name: string) => {
  const tidy = name.trim().toLowerCase();
  return COLUMNS.find((column) => column === tidy);
};

/** Reads the file into rows of text. Throws when something is wrong with the whole file. */
export function readRecords(name: string, content: Buffer): ImportRecord[] {
  const type = /\.(csv|json)$/i.exec(name)?.[1].toLowerCase();
  if (!type) {
    throw refuseFile([{ code: 'FILE_TYPE' }]);
  }
  const text = decode(content);
  const read = type === 'csv' ? readCsv : readJson;
  const records = isBlank(text) ? [] : read(text);
  if (records.length === 0) {
    throw refuseFile([{ code: 'FILE_EMPTY' }]);
  }
  if (records.length > MAX_ROWS) {
    throw tooManyRows();
  }
  return records;
}

function decode(content: Buffer) {
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(content);
  } catch {
    throw refuseFile([{ code: 'FILE_ENCODING' }]);
  }
}

function readCsv(text: string): ImportRecord[] {
  const records: ImportRecord[] = [];
  let columns: (Column | undefined)[] | undefined;
  readLines(text, (line, row) => {
    if (!columns) {
      columns = readHeader(line);
      return;
    }
    const cells: Cells = {};
    for (const [place, cell] of line.entries()) {
      const column = columns[place];
      if (column) {
        cells[column] = cell;
      } else if (!isBlank(cell)) {
        throw broken(row);
      }
    }
    records.push({ row, cells });
    // Checked here too, since reading a long file to its end can take a minute.
    if (records.length > MAX_ROWS) {
      throw tooManyRows();
    }
  });
  return records;
}

/** Calls `onLine` for every line with some text. Blank ones still count in `row`, as in Excel. */
function readLines(
  text: string,
  onLine: (line: string[], row: number) => void,
) {
  // Column names have neither of the two signs, so the first line shows which one is used.
  const header = /[^\s,;"].*/.exec(text)?.[0] ?? '';
  try {
    parse(text, {
      delimiter: header.includes(';') ? ';' : ',',
      record_delimiter: ['\r\n', '\n', '\r'],
      relax_column_count: true,
      // Left in, a file of blank lines would keep the server busy for minutes.
      skip_empty_lines: true,
      on_record: (line: string[], { records, empty_lines }) => {
        if (!line.every(isBlank)) {
          onLine(line, records + empty_lines);
        }
        return null;
      },
    });
  } catch (error) {
    if (error instanceof CsvError) {
      throw broken(Number(error.records) + Number(error.empty_lines) + 1);
    }
    throw error;
  }
}

/** The column in each place. A place without a name must stay empty in every row. */
function readHeader(names: string[]) {
  const columns = names.map(columnOf);
  const errors: ImportErrorDto[] = [];
  for (const [place, name] of names.entries()) {
    const column = columns[place];
    if (!column && !isBlank(name)) {
      errors.push({ field: name.trim(), code: 'COLUMN_UNKNOWN' });
    } else if (column && columns.indexOf(column) !== place) {
      errors.push({ field: column, code: 'COLUMN_REPEATED' });
    }
  }
  for (const column of REQUIRED) {
    if (!columns.includes(column)) {
      errors.push({ field: column, code: 'COLUMN_MISSING' });
    }
  }
  if (errors.length > 0) {
    throw refuseFile(errors);
  }
  return columns;
}

function readJson(text: string): ImportRecord[] {
  const errors: ImportErrorDto[] = [];
  const records = parseJson(text).map((item, index) => {
    const row = index + 1;
    if (typeof item !== 'object' || item === null || Array.isArray(item)) {
      throw broken(row);
    }
    const cells: Cells = {};
    for (const [name, value] of Object.entries(item)) {
      const column = columnOf(name);
      if (column) {
        cells[column] = textOf(value, row);
      } else {
        errors.push({ row, field: name, code: 'COLUMN_UNKNOWN' });
      }
    }
    return { row, cells };
  });
  if (errors.length > 0) {
    throw refuseFile(errors);
  }
  return records;
}

function parseJson(text: string): unknown[] {
  try {
    const list: unknown = JSON.parse(text);
    if (Array.isArray(list)) {
      return list;
    }
  } catch {
    // Said below, the same as for JSON that is not a list.
  }
  throw broken();
}

function textOf(value: unknown, row: number) {
  if (value === null) {
    return '';
  }
  if (typeof value !== 'string' && typeof value !== 'number') {
    throw broken(row);
  }
  return String(value);
}
