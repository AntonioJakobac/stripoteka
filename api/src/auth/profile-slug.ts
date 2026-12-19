const LETTERS: Record<string, string> = {
  č: 'c',
  ć: 'c',
  š: 's',
  ž: 'z',
  đ: 'dj',
};

/** Nobody may register under a name that looks like it belongs to us. */
const RESERVED = ['admin', 'urednik', 'stripoteka'];

/** "Čika Đorđe" becomes "cika-djordje". Expects a name that passed signUpSchema. */
export const toProfileSlug = (shelfName: string) =>
  shelfName
    .toLowerCase()
    .replace(/[čćšžđ]/g, (letter) => LETTERS[letter])
    .replace(/[ -]+/g, '-');

export const isReserved = (slug: string) => RESERVED.includes(slug);
