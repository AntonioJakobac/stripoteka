import { isReserved } from './profile-slug.js';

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
