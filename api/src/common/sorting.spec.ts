import { compareNumbers, sortByName } from './sorting.js';

describe('compareNumbers', () => {
  it('puts missing numbers last', () => {
    expect([null, 10, null, 2].toSorted(compareNumbers)).toEqual([
      2,
      10,
      null,
      null,
    ]);
  });
});

describe('sortByName', () => {
  it('follows the Serbian Latin alphabet', () => {
    const names = [
      'Đorđe',
      'Zec',
      'Džep',
      'Ćup',
      'Duga',
      'Žaba',
      'Čvor',
      'Cvet',
    ];

    const sorted = sortByName(names.map((name) => ({ name })));

    expect(sorted.map(({ name }) => name)).toEqual([
      'Cvet',
      'Čvor',
      'Ćup',
      'Duga',
      'Džep',
      'Đorđe',
      'Zec',
      'Žaba',
    ]);
  });
});
