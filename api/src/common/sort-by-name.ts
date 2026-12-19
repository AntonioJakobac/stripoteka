const collator = new Intl.Collator('sr-Latn');

/** Sorts in Serbian Latin order: c, č, ć, d, dž, đ… */
export function sortByName<T extends { name: string }>(items: T[]): T[] {
  return items.toSorted((a, b) => collator.compare(a.name, b.name));
}
