import { isOneMistakeAway } from './one-mistake.js';

describe('rule 10: one mistake in a word', () => {
  it.each([
    ['a wrong letter', 'orbifa', 'orbita'],
    ['a wrong first letter', 'irbita', 'orbita'],
    ['a wrong last letter', 'orbite', 'orbita'],
    ['a missing letter', 'orbta', 'orbita'],
    ['a missing last letter', 'orbit', 'orbita'],
    ['an extra letter', 'orbiita', 'orbita'],
    ['an extra first letter', 'oorbita', 'orbita'],
    ['two swapped letters', 'orbtia', 'orbita'],
    ['two swapped first letters', 'robita', 'orbita'],
    ['no mistake', 'orbita', 'orbita'],
  ])('allows %s', (_mistake, typed, word) => {
    expect(isOneMistakeAway(typed, word)).toBe(true);
  });

  it.each([
    ['two wrong letters', 'orfifa', 'orbita'],
    ['two missing letters', 'orbi', 'orbita'],
    ['a swap over a letter', 'obrita', 'oribta'],
    ['a wrong and a missing letter', 'orfia', 'orbita'],
  ])('refuses %s', (_mistake, typed, word) => {
    expect(isOneMistakeAway(typed, word)).toBe(false);
  });
});
