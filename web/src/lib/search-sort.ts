import type { SearchSort } from '@/services/http/search';

/** In the order in which the site shows them. The usual order needs no name in the address. */
export const SORTS = [
  { sort: undefined, name: undefined, text: 'bySeries' },
  { sort: 'rating', name: 'ocena', text: 'byRating' },
  { sort: 'year', name: 'godina', text: 'byYear' },
] as const satisfies { sort?: SearchSort; name?: string; text: string }[];

export const sortFrom = (poredaj: string | string[] | undefined) =>
  SORTS.find(({ name }) => name === poredaj) ?? SORTS[0];
