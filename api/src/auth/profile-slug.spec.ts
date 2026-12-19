import { isReserved, toProfileSlug } from './profile-slug.js';

describe('toProfileSlug', () => {
  it.each([
    ['Čika Đorđe', 'cika-djordje'],
    ['čćžšđ ČĆŽŠĐ', 'cczsdj-cczsdj'],
    ['Ana-Marija', 'ana-marija'],
    ['Ana - -- Marija 2', 'ana-marija-2'],
  ])('rule 3: turns "%s" into "%s"', (shelfName, slug) => {
    expect(toProfileSlug(shelfName)).toBe(slug);
  });
});

describe('isReserved', () => {
  it('rule 4: reserves only our own names', () => {
    const slugs = ['admin', 'urednik', 'stripoteka', 'admin-2', 'jelena'];

    expect(slugs.filter(isReserved)).toEqual([
      'admin',
      'urednik',
      'stripoteka',
    ]);
  });
});
