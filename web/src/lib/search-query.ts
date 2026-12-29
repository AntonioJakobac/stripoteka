type Param = string | string[] | undefined;

/** The most that a search can have, as on the server. */
export const MAX_SEARCH_LENGTH = 100;

/** Tidied like on the server, so the page shows what was really searched. */
export const searchFrom = (q: Param) =>
  typeof q === 'string'
    ? q
        .normalize()
        .replace(/[\s\p{Cc}]+/gu, ' ')
        .trim()
    : '';

export const pageFrom = (strana: Param) =>
  typeof strana === 'string' ? strana : undefined;

/** The address of one page of a list with a search. */
export function listPath(
  path: string,
  search: string,
  page?: string,
  sort?: string,
) {
  const query = new URLSearchParams({
    ...(search && { q: search }),
    ...(sort && { poredaj: sort }),
    ...(page && page !== '1' && { strana: page }),
  }).toString();
  return query ? `${path}?${query}` : path;
}
