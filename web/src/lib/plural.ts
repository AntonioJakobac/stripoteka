const rules = new Intl.PluralRules('sr-Latn');

/** The noun forms for 1, 2 and 5, for example broj, broja, brojeva. */
type Forms = [one: string, few: string, many: string];

export const ISSUE: Forms = ['broj', 'broja', 'brojeva'];
/** After „od“, for example 3 od 21 broja. */
export const ISSUE_OF: Forms = ['broja', 'broja', 'brojeva'];
export const SERIES: Forms = ['serijal', 'serijala', 'serijala'];
export const COMIC: Forms = ['strip', 'stripa', 'stripova'];
export const PAGE: Forms = ['strana', 'strane', 'strana'];
export const EDITION: Forms = ['izdanje', 'izdanja', 'izdanja'];

export function pluralize(count: number, [one, few, many]: Forms) {
  const form = rules.select(count);
  return form === 'one' ? one : form === 'few' ? few : many;
}

export function countOf(count: number, forms: Forms) {
  return `${count} ${pluralize(count, forms)}`;
}
