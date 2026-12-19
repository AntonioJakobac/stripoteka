import { visibleCover } from './visible-cover.js';

describe('visibleCover', () => {
  it('returns the path when we have permission', () => {
    expect(visibleCover({ coverPath: 'a.webp', coverAllowed: true })).toBe(
      'a.webp',
    );
  });

  it('hides the path when we do not have permission', () => {
    expect(
      visibleCover({ coverPath: 'a.webp', coverAllowed: false }),
    ).toBeNull();
  });
});
