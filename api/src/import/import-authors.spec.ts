import { readAuthors, writeAuthors } from './import-authors.js';

describe('readAuthors', () => {
  it('rule 15: reads names with roles, separated by |', () => {
    expect(readAuthors('Vesna Murat:scenario|Damir Lukin:crtež')).toEqual([
      { name: 'Vesna Murat', role: 'WRITER' },
      { name: 'Damir Lukin', role: 'ARTIST' },
    ]);
  });

  it.each([
    ['crtez', 'ARTIST'],
    [' CRTEŽ ', 'ARTIST'],
    ['Scenario', 'WRITER'],
    ['boja', 'COLORIST'],
    ['crtez\u030C', 'ARTIST'],
  ])('rule 15: knows the role "%s"', (role, expected) => {
    expect(readAuthors(`Ana Ras:${role}`)).toEqual([
      { name: 'Ana Ras', role: expected },
    ]);
  });

  it('rule 15: skips empty parts and leaves the cell empty when there are none', () => {
    expect(readAuthors('')).toEqual([]);
    expect(readAuthors(' | ')).toEqual([]);
    expect(readAuthors('|Ana Ras:boja||')).toEqual([
      { name: 'Ana Ras', role: 'COLORIST' },
    ]);
  });

  it.each([
    'Vesna Murat',
    'Vesna Murat:',
    ':scenario',
    '  :scenario',
    'Vesna Murat:pisac',
    'Vesna Murat:scenario,Damir Lukin:crtež',
    'Vesna Murat:scenario;Damir Lukin:crtež',
    'Ana: Ras:boja',
  ])('rule 15: refuses "%s"', (cell) => {
    expect(readAuthors(cell)).toBeUndefined();
  });
});

describe('writeAuthors', () => {
  it('rule 15: writes authors as the file does', () => {
    expect(
      writeAuthors([
        { name: 'Vesna Murat', role: 'WRITER' },
        { name: 'Damir Lukin', role: 'ARTIST' },
        { name: 'Ana Ras', role: 'COLORIST' },
      ]),
    ).toBe('Vesna Murat:scenario|Damir Lukin:crtež|Ana Ras:boja');
  });
});
