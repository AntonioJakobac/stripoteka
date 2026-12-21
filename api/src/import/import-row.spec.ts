import { Cells } from './import-file.js';
import { readRow } from './import-row.js';

const GOOD: Cells = {
  izdavac: 'Plavi vagon',
  serijal: 'Kapetan Bura',
  naslov: 'Svetionik koji ne spava',
  broj: '12',
  godina: '2024',
  strana: '96',
  autori: 'Vesna Murat:scenario',
  delo: '',
};

const check = (cells: Cells) =>
  readRow({ row: 7, cells: { ...GOOD, ...cells } });

describe('readRow', () => {
  it('rule 10: reads a good row', () => {
    expect(check({})).toEqual({
      errors: [],
      row: {
        row: 7,
        publisher: 'Plavi vagon',
        series: 'Kapetan Bura',
        title: 'Svetionik koji ne spava',
        number: 12,
        year: 2024,
        pageCount: 96,
        authors: [{ name: 'Vesna Murat', role: 'WRITER' }],
        work: null,
      },
    });
  });

  it('rule 10: tidies spaces as the form does', () => {
    const { row } = check({
      naslov: '  Svetionik   koji ne spava ',
      broj: ' 12 ',
    });
    expect(row?.title).toBe('Svetionik koji ne spava');
    expect(row?.number).toBe(12);
  });

  it('rule 13: empty cells say nothing', () => {
    const { row, errors } = check({
      broj: '',
      godina: ' ',
      strana: undefined,
      autori: '',
      delo: '',
    });
    expect(errors).toEqual([]);
    expect(row).toMatchObject({
      number: null,
      year: null,
      pageCount: null,
      authors: [],
      work: null,
    });
  });

  it('rule 16: reads the name of the story', () => {
    expect(check({ delo: ' Svetionik ' }).row?.work).toBe('Svetionik');
  });

  it.each([
    ['izdavac', { izdavac: '' }],
    ['serijal', { serijal: undefined }],
    ['naslov', { naslov: '  ' }],
  ])('rule 8: %s is required', (field, cells) => {
    const { row, errors } = check(cells);
    expect(row).toBeUndefined();
    expect(errors).toEqual([expect.objectContaining({ row: 7, field })]);
  });

  it.each([
    ['broj', '12a', 'NUMBER_RANGE'],
    ['broj', '-1', 'NUMBER_RANGE'],
    ['broj', '1.5', 'NUMBER_RANGE'],
    ['godina', '1800', 'YEAR_RANGE'],
    ['strana', '0', 'PAGE_COUNT_RANGE'],
    ['naslov', '!!!', 'NO_LETTERS'],
    ['naslov', 'Светионик', 'LATIN_ONLY'],
    ['izdavac', 'x'.repeat(200), 'NAME_LENGTH'],
    ['autori', 'Vesna Murat', 'AUTHOR_FORMAT'],
    ['autori', 'Vesna Murat:scenario|vesna murat:scenario', 'AUTHOR_REPEATED'],
  ])('rule 10: %s "%s" gives %s', (field, cell, code) => {
    expect(check({ [field]: cell }).errors).toEqual([{ row: 7, field, code }]);
  });

  it('rule 10: a row with wrong values beside its key is still known', () => {
    const { row, errors } = check({
      godina: 'davno',
      strana: '0',
      autori: 'Vesna Murat',
      delo: 'x'.repeat(201),
    });
    expect(errors.map(({ field }) => field)).toEqual([
      'godina',
      'strana',
      'delo',
      'autori',
    ]);
    expect(row).toMatchObject({
      number: 12,
      year: null,
      pageCount: null,
      authors: [],
      work: null,
    });
  });

  it('rule 10: a row with a wrong number is not known', () => {
    const { row } = check({ broj: 'dvanaest' });
    expect(row).toBeUndefined();
  });
});
