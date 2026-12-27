const rules = new Intl.PluralRules('sr-Latn');

/** The noun forms for 1, 2 and 5, for example strip, stripa, stripova. */
type Forms = [one: string, few: string, many: string];

export const COMIC: Forms = ['strip', 'stripa', 'stripova'];
export const PAGE: Forms = ['strana', 'strane', 'strana'];

/** Only for the admin pages, until their texts move to messages/sr.json. */
export function countOf(count: number, [one, few, many]: Forms) {
  const form = rules.select(count);
  return `${count} ${form === 'one' ? one : form === 'few' ? few : many}`;
}
