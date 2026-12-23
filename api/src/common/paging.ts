/** A page that does not exist opens the first one. */
export function pageAt(wantedPage: number, total: number, pageSize: number) {
  const lastPage = Math.max(1, Math.ceil(total / pageSize));
  const page = wantedPage <= lastPage ? wantedPage : 1;
  return { page, lastPage, skip: (page - 1) * pageSize };
}
