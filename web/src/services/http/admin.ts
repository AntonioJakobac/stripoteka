import { ApiBase, type Schemas } from './api-base';

export type AdminEdition = Schemas['AdminEditionListItemDto'];

type Search = { q?: string; page?: string };

/** One kind of record in the catalog. `cookie` is for pages made on the server. */
class AdminApi<List> extends ApiBase {
  constructor(private readonly path: string) {
    super();
  }

  getList(cookie: string, search?: Search) {
    return this.get<List>(this.path, {
      headers: { Cookie: cookie },
      params: search,
    });
  }
}

export const adminEditionsApi = new AdminApi<Schemas['AdminEditionPageDto']>(
  '/admin/editions',
);
export const adminSeriesApi = new AdminApi<Schemas['AdminSeriesListItemDto'][]>(
  '/admin/series',
);
export const adminPublishersApi = new AdminApi<
  Schemas['AdminPublisherListItemDto'][]
>('/admin/publishers');
export const adminAuthorsApi = new AdminApi<Schemas['AdminAuthorDto'][]>(
  '/admin/authors',
);
