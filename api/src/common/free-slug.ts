/** Returns the slug itself, or the first free one of slug-2, slug-3… */
export function freeSlug(slug: string, rows: { slug: string }[]) {
  const taken = new Set(rows.map((row) => row.slug));
  let free = slug;
  for (let next = 2; taken.has(free); next++) {
    free = `${slug}-${next}`;
  }
  return free;
}
