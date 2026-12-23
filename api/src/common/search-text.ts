import { LETTERS } from '@stripoteka/schemas';

/** Letters that need more than removing a mark. Without marks, đ is typed both as dj and as d. */
const FOLDED: Record<string, string> = {
  ...LETTERS,
  đ: 'd',
  а: 'a',
  б: 'b',
  в: 'v',
  г: 'g',
  д: 'd',
  ђ: 'd',
  е: 'e',
  ж: 'z',
  з: 'z',
  и: 'i',
  ј: 'j',
  к: 'k',
  л: 'l',
  љ: 'lj',
  м: 'm',
  н: 'n',
  њ: 'nj',
  о: 'o',
  п: 'p',
  р: 'r',
  с: 's',
  т: 't',
  ћ: 'c',
  у: 'u',
  ф: 'f',
  х: 'h',
  ц: 'c',
  ч: 'c',
  џ: 'dz',
  ш: 's',
};

/**
 * The words of a text as search compares them: "Šetač, Ђорђе!" becomes "setac dorde".
 * After a change here, run `npm run search-text`, or saved comics are not found.
 */
export const fold = (text: string) =>
  text
    .normalize('NFKD')
    .toLowerCase()
    .replace(/\p{M}/gu, '')
    .replace(/\P{ASCII}/gu, (letter) => FOLDED[letter] ?? letter)
    .replace(/dj/g, 'd')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();

/**
 * What is saved for a search to look through. The spaces around it make every word
 * start and end with one, and the line keeps the words of two names apart.
 */
export const searchTextOf = (...names: string[]) =>
  ` ${names.map(fold).join(' | ')} `;
