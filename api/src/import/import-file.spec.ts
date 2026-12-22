import { HttpException } from '@nestjs/common';
import { readRecords } from './import-file.js';

const HEADER = 'izdavac,serijal,naslov,broj';

const read = (text: string | Buffer, name = 'stripovi.csv') =>
  readRecords(name, Buffer.isBuffer(text) ? text : Buffer.from(text));

/** The errors that the whole file is refused with. */
function refusal(text: string | Buffer, name?: string) {
  try {
    read(text, name);
  } catch (error) {
    if (error instanceof HttpException) {
      return error.getResponse();
    }
    throw error;
  }
  throw new Error('the file was not refused');
}

const refused = (...errors: object[]) => ({ errors });

describe('readRecords', () => {
  describe('file', () => {
    it.each(['stripovi.txt', 'stripovi', 'stripovi.csv.txt', 'csv'])(
      'rule 5: refuses the name %s',
      (name) => {
        expect(refusal(`${HEADER}\nA,B,C,1`, name)).toEqual(
          refused({ code: 'FILE_TYPE' }),
        );
      },
    );

    it('rule 5: knows the type in any case of letters', () => {
      expect(read(`${HEADER}\nA,B,C,1`, 'STRIPOVI.CSV')).toHaveLength(1);
      expect(read('[{"izdavac":"A"}]', 'Stripovi.Json')).toHaveLength(1);
    });

    it('rule 5: reads UTF-8 with and without BOM', () => {
      const text = `${HEADER}\nPlavi vagon,Kapetan Bura,Šifra,1`;
      const withBom = Buffer.concat([
        Buffer.from([0xef, 0xbb, 0xbf]),
        Buffer.from(text),
      ]);
      const [plain] = read(text);
      const [marked] = read(withBom);
      expect(marked).toEqual(plain);
      expect(plain.cells.naslov).toBe('Šifra');
    });

    it('rule 5: refuses text that is not UTF-8', () => {
      const latin2 = Buffer.from([
        ...Buffer.from(`${HEADER}\nA,B,`),
        0x8a,
        0x0a,
      ]);
      expect(refusal(latin2)).toEqual(refused({ code: 'FILE_ENCODING' }));
    });

    it.each([
      ['an empty file', ''],
      ['only blank lines', '\n \n,,\n'],
      ['only the header', `${HEADER}\n`],
      ['the header and blank rows', `${HEADER}\n,,,\n\n`],
    ])('rule 5: refuses %s as empty', (_, text) => {
      expect(refusal(text)).toEqual(refused({ code: 'FILE_EMPTY' }));
    });

    it.each([
      ['CSV', 'stripovi.csv'],
      ['JSON', 'stripovi.json'],
    ])('rule 5: takes 1000 comics in %s, but not 1001', (_, name) => {
      const file = (count: number) =>
        name.endsWith('.csv')
          ? [HEADER, ...Array.from({ length: count }, () => 'A,B,C,1')].join(
              '\n',
            )
          : JSON.stringify(
              Array.from({ length: count }, () => ({ naslov: 'C' })),
            );
      expect(read(file(1000), name)).toHaveLength(1000);
      expect(refusal(file(1001), name)).toEqual(
        refused({ code: 'TOO_MANY_ROWS' }),
      );
    });

    it('rule 5: an empty JSON list is empty', () => {
      expect(refusal('[]', 'a.json')).toEqual(refused({ code: 'FILE_EMPTY' }));
    });
  });

  describe('CSV', () => {
    it('rule 6: takes the semicolon when it separates the header', () => {
      const [record] = read(
        'izdavac;serijal;naslov;broj\nPlavi vagon;Kapetan Bura;Bura, opet;12',
      );
      expect(record.cells).toEqual({
        izdavac: 'Plavi vagon',
        serijal: 'Kapetan Bura',
        naslov: 'Bura, opet',
        broj: '12',
      });
    });

    it('rule 6: a cell in quotes may hold the delimiter, quotes and new lines', () => {
      const [record] = read(
        `${HEADER}\n"Plavi, vagon",B,"Reč ""more""\nsa dva reda",1`,
      );
      expect(record.cells.izdavac).toBe('Plavi, vagon');
      expect(record.cells.naslov).toBe('Reč "more"\nsa dva reda');
    });

    it('rule 6: the first line that is not blank is the header', () => {
      const records = read(`\n,,\n${HEADER}\nA,B,C,1`);
      expect(records).toEqual([
        {
          row: 4,
          cells: { izdavac: 'A', serijal: 'B', naslov: 'C', broj: '1' },
        },
      ]);
    });

    it('rules 6 and 9: skips blank rows, but counts them as Excel does', () => {
      const records = read(
        `${HEADER}\r\nA,B,"dva\r\nreda",1\r\n\r\n ,,\r\nA,B,C,2\r\n`,
      );
      expect(records.map(({ row }) => row)).toEqual([2, 5]);
    });

    it('rules 6 and 9: counts blank lines before a row that cannot be read', () => {
      expect(refusal(`\n${HEADER}\n\n ,\nA,"B"x,C,1`)).toEqual(
        refused({ row: 5, code: 'FILE_BROKEN' }),
      );
    });

    it('rule 6: 2 MB of blank lines are read quickly', () => {
      const blank = '\n'.repeat(2 * 1024 * 1024 - 100);
      const [record] = read(`${HEADER}${blank}A,B,C`);
      expect(record.row).toBe(blank.length + 1);
    });

    it('rule 5: 2 MB of short rows are refused quickly', () => {
      const short = 'A\n'.repeat(1024 * 1024 - 100);
      expect(refusal(`${HEADER}\n${short}`)).toEqual(
        refused({ code: 'TOO_MANY_ROWS' }),
      );
    });

    it('rule 6: skips a column without a name that is empty in every row', () => {
      const [record] = read(`izdavac,,serijal,naslov,\nA,,B,C, `);
      expect(record.cells).toEqual({ izdavac: 'A', serijal: 'B', naslov: 'C' });
    });

    it('rule 6: a cell in a column without a name breaks the file at that row', () => {
      expect(refusal(`izdavac,serijal,naslov\nA,B,C\nA,B,C,višak`)).toEqual(
        refused({ row: 3, code: 'FILE_BROKEN' }),
      );
    });

    it('rule 6: missing cells at the end of a row are empty', () => {
      const [record] = read(`${HEADER},godina\nA,B`);
      expect(record.cells).toEqual({ izdavac: 'A', serijal: 'B' });
    });

    it.each([
      ['a quote that is never closed', `${HEADER}\nA,B,C,1\nA,"B,C,1\n`, 3],
      ['text after a closing quote', `${HEADER}\nA,"B"x,C,1`, 2],
      ['a quote inside a cell', `${HEADER}\nA,B,C,1\nA,B,C,1\nA,B"",C,1`, 4],
    ])('rule 6: %s breaks the file at its row', (_, text, row) => {
      expect(refusal(text)).toEqual(refused({ row, code: 'FILE_BROKEN' }));
    });
  });

  describe('columns', () => {
    it('rule 8: ignores case and spaces in column names', () => {
      const [record] = read(' IZDAVAC ,Serijal,naslov ,Delo\nA,B,C,D');
      expect(record.cells).toEqual({
        izdavac: 'A',
        serijal: 'B',
        naslov: 'C',
        delo: 'D',
      });
    });

    it('rule 8: shows every wrong column of a CSV file at once', () => {
      expect(
        refusal('izdavac,Izdavač,naslov,izdavac,strane\nA,B,C,D,E'),
      ).toEqual(
        refused(
          { field: 'Izdavač', code: 'COLUMN_UNKNOWN' },
          { field: 'izdavac', code: 'COLUMN_REPEATED' },
          { field: 'strane', code: 'COLUMN_UNKNOWN' },
          { field: 'serijal', code: 'COLUMN_MISSING' },
        ),
      );
    });

    it('rule 8: in JSON an unknown field is an error of its item', () => {
      const json = JSON.stringify([
        { izdavac: 'A' },
        { izdavac: 'A', Strane: 96, cena: 5 },
      ]);
      expect(refusal(json, 'a.json')).toEqual(
        refused(
          { row: 2, field: 'Strane', code: 'COLUMN_UNKNOWN' },
          { row: 2, field: 'cena', code: 'COLUMN_UNKNOWN' },
        ),
      );
    });
  });

  describe('JSON', () => {
    it('rules 7 and 9: reads a list of objects, counted from 1', () => {
      const json = JSON.stringify([
        { izdavac: 'A', serijal: 'B', naslov: 'C', broj: 12, godina: null },
        { ' Naslov ': 'D', strana: '' },
      ]);
      expect(read(json, 'a.json')).toEqual([
        {
          row: 1,
          cells: {
            izdavac: 'A',
            serijal: 'B',
            naslov: 'C',
            broj: '12',
            godina: '',
          },
        },
        { row: 2, cells: { naslov: 'D', strana: '' } },
      ]);
    });

    it('rule 7: the last of two same keys wins', () => {
      const [record] = read('[{"naslov":"prvi","naslov":"drugi"}]', 'a.json');
      expect(record.cells.naslov).toBe('drugi');
    });

    it.each([
      ['text that is not JSON', '[{"naslov":', undefined],
      ['an object instead of a list', '{"naslov":"C"}', undefined],
      ['an item that is not an object', '[{"naslov":"C"},["C"]]', 2],
      ['an item that is null', '[null]', 1],
      ['a value that is a list', '[{"naslov":"C"},{"autori":["A"]}]', 2],
      ['a value that is true', '[{"broj":true}]', 1],
    ])('rule 7: %s breaks the file', (_, json, row) => {
      expect(refusal(json, 'a.json')).toEqual(
        refused({ row, code: 'FILE_BROKEN' }),
      );
    });
  });
});
