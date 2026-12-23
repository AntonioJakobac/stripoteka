const collator = new Intl.Collator('sr-Latn');

/** Serbian Latin order: c, č, ć, d, dž, đ… PostgreSQL would mix c and č. */
export function compareText(a: string, b: string) {
  return collator.compare(a, b);
}

/** Missing numbers go last. */
export function compareNumbers(a: number | null, b: number | null) {
  return a === b ? 0 : (a ?? Infinity) - (b ?? Infinity);
}

type InSeries = { number: number | null; year: number | null; title: string };

/** The order of editions in a series. */
export const compareEditions = (a: InSeries, b: InSeries) =>
  compareNumbers(a.number, b.number) ||
  compareNumbers(a.year, b.year) ||
  compareText(a.title, b.title);

export function sortByName<T extends { name: string }>(items: T[]): T[] {
  return items.toSorted((a, b) => compareText(a.name, b.name));
}
