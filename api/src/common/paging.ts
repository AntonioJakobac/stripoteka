/** A page after the last one opens the first one, or the last one where the list says so. */
export function pageAt(
  wantedPage: number,
  total: number,
  pageSize: number,
  tooLarge: 'first' | 'last' = 'first',
) {
  const lastPage = Math.max(1, Math.ceil(total / pageSize));
  const instead = tooLarge === 'last' ? lastPage : 1;
  const page = wantedPage <= lastPage ? wantedPage : instead;
  return { page, lastPage, skip: (page - 1) * pageSize };
}
