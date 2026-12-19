import { sortByName } from './sort-by-name.js';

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
