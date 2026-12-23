/** Letters that do not split into a base letter and a mark. */
export const LETTERS: Record<string, string> = {
  đ: 'dj',
  ð: 'd',
  ø: 'o',
  ł: 'l',
  ß: 'ss',
  æ: 'ae',
  œ: 'oe',
  þ: 'th',
  ı: 'i',
  ħ: 'h',
  ŧ: 't',
};

/** "Čika Đorđe" becomes "cika-djordje". Empty when no letter or digit is left. */
export const toSlug = (text: string) =>
  text
    // Some signs split into capital letters, like № into No, so this goes first.
    .normalize('NFKD')
    .toLowerCase()
    .replace(/\p{M}/gu, '')
    .replace(/[^a-z0-9]/g, (character) => LETTERS[character] ?? '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
