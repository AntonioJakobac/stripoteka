import { freeSlug } from './free-slug.js';

describe('freeSlug', () => {
  it.each([
    [[], 'bura'],
    [['bura-2', 'burazer'], 'bura'],
    [['bura'], 'bura-2'],
    [['bura', 'bura-2', 'bura-4'], 'bura-3'],
  ])('rule 24: when %j are taken, gives "%s"', (taken, expected) => {
    const rows = taken.map((slug) => ({ slug }));
    expect(freeSlug('bura', rows)).toBe(expected);
  });
});
