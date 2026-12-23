import { fold, searchTextOf } from './search-text.js';

describe('fold', () => {
  it.each([
    ['rule 1', 'KAPETAN Bura', 'kapetan bura'],
    ['rule 2', 'Šetač ČĆŽ', 'setac ccz'],
    ['rule 2', 'S\u030cuma', 'suma'],
    [
      'rule 2',
      'Élan Ørsted Łódź Straße Ægir',
      'elan orsted lodz strasse aegir',
    ],
    ['rule 2', 'мы 漫画', 'mы 漫画'],
    ['rule 3', 'Đorđe', 'dorde'],
    ['rule 3', 'Djordje', 'dorde'],
    ['rule 3', 'Dorde', 'dorde'],
    ['rule 3', 'D. Jovanović', 'd jovanovic'],
    ['rule 4', 'Ђорђе надјачати', 'dorde nadacati'],
    ['rule 4', 'Орбита Љубав Његош џеп', 'orbita ljubav njegos dzep'],
    ['rule 4', 'абвгдежзијклмнопрстћуфхцчш', 'abvgdezzijklmnoprstcufhccs'],
    ['rule 4', 'Kapетан', 'kapetan'],
    ['rule 5', '  Kapetan-Bura!  12 ', 'kapetan bura 12'],
    ['rule 15', '?!… %_\\', ''],
  ])('%s: "%s" becomes "%s"', (_rule, text, folded) => {
    expect(fold(text)).toBe(folded);
  });
});

it('rule 6: keeps the names of a series apart', () => {
  expect(searchTextOf('Kapetan Bura', 'Captain Storm')).toBe(
    ' kapetan bura | captain storm ',
  );
});
