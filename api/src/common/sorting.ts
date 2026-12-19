const collator = new Intl.Collator('sr-Latn');

/** Serbian Latin order: c, č, ć, d, dž, đ… PostgreSQL would mix c and č. */
export function compareText(a: string, b: string) {
  return collator.compare(a, b);
}

/** Missing numbers go last. */
export function compareNumbers(a: number | null, b: number | null) {
  return a === b ? 0 : (a ?? Infinity) - (b ?? Infinity);
}

export function sortByName<T extends { name: string }>(items: T[]): T[] {
  return items.toSorted((a, b) => compareText(a.name, b.name));
}
