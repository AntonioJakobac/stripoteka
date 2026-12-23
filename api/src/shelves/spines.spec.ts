import { SpineEdition, spinesOf } from './spines.js';

/** "1 (2) -3" is: 1 on the shelf, 2 is a gap, 3 is not shown. An "x" has no number. */
const editions = (text: string) =>
  text.split(' ').map((word): SpineEdition => {
    const name = word.replace(/[()-]/g, '');
    return {
      slug: `s-${name}`,
      title: name,
      number: name === 'x' ? null : Number(name),
      place: word.startsWith('(')
        ? 'gap'
        : word.startsWith('-')
          ? 'none'
          : 'shelf',
    };
  });

const shown = (text: string) =>
  spinesOf(editions(text))
    .map(({ onShelf, title, number, lastNumber }) => {
      const name = title ?? `${number}..${lastNumber}`;
      return onShelf ? name : `(${name})`;
    })
    .join(' ');

describe('spinesOf', () => {
  it.each([
    ['three gaps stay', '1 (2) (3) (4) 5', '1 (2) (3) (4) 5'],
    ['four gaps are joined', '1 (2) (3) (4) (5) 6', '1 (2..5) 6'],
    ['at both ends', '(1) (2) (3) (4) 5 (6) (7) (8) (9)', '(1..4) 5 (6..9)'],
    ['numbers may be missing', '(1) (2) (7) (9) 10', '(1..9) 10'],
    ['not shown is skipped', '(1) (2) -3 (4) (5)', '(1..5)'],
    ['without a number is not joined', '(1) (2) (3) (x)', '(1) (2) (3) (x)'],
    ['nothing', '-1', ''],
  ])('%s', (_name, text, expected) => {
    expect(shown(text)).toBe(expected);
  });

  it('a joined gap leads to no edition, and says how many it stands for', () => {
    expect(spinesOf(editions('(1) (2) -3 (50) (200)'))).toEqual([
      {
        onShelf: false,
        number: 1,
        lastNumber: 200,
        count: 4,
        slug: null,
        title: null,
      },
    ]);
  });
});
