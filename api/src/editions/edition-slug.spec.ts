import { editionSlug } from './edition-slug.js';

describe('editionSlug', () => {
  it.each([
    ['Kapetan Bura', 'Oluja', 12, 'kapetan-bura-12'],
    ['Kapetan Bura', 'Oluja', 0, 'kapetan-bura-0'],
    ['Kapetan Bura', 'Žuta oluja', null, 'kapetan-bura-zuta-oluja'],
    ['Crni potok', 'Crni Potok!', null, 'crni-potok'],
    ['Crni potok', 'Crni potok', 1, 'crni-potok-1'],
  ])(
    'rule 23: in "%s", "%s" with number %s gets "%s"',
    (series, title, number, slug) => {
      expect(editionSlug(series, { title, number })).toBe(slug);
    },
  );
});
