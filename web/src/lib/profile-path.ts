import type { Shelf } from '@/services/http/shelves';

/** The names of the shelves in the address. The first shelf needs none. */
const NAMES: Partial<Record<Shelf, string>> = {
  read: 'procitano',
  wanted: 'zelim',
};

export const shelfFrom = (polica: string | string[] | undefined): Shelf =>
  polica === NAMES.read ? 'read' : polica === NAMES.wanted ? 'wanted' : 'owned';

export function profilePath(slug: string, shelf: Shelf = 'owned', page = 1) {
  const name = NAMES[shelf];
  const query = new URLSearchParams({
    ...(name && { polica: name }),
    ...(page > 1 && { strana: String(page) }),
  }).toString();
  return `/korisnik/${slug}${query && `?${query}`}`;
}
