import type {
  AuthorForm,
  EditionForm,
  PublisherForm,
  SeriesForm,
} from '@stripoteka/schemas';
import { ApiBase, FORM, type Schemas } from './api-base';

export type AdminEdition = Schemas['AdminEditionDto'];
export type AdminEditionListItem = Schemas['AdminEditionListItemDto'];
export type AdminWork = Schemas['AdminWorkDto'];
export type AdminSeries = Schemas['AdminSeriesDto'];
export type AdminSeriesListItem = Schemas['AdminSeriesListItemDto'];
export type AdminPublisher = Schemas['AdminPublisherDto'];
export type AdminPublisherListItem = Schemas['AdminPublisherListItemDto'];
export type AdminAuthor = Schemas['AdminAuthorDto'];

type Search = { q?: string; page?: string };

/** One kind of record in the catalog. `cookie` is for pages made on the server. */
export class AdminApi<Form, Item, List> extends ApiBase {
  constructor(private readonly path: string) {
    super();
  }

  getList(cookie: string, search?: Search) {
    return this.get<List>(this.path, {
      headers: { Cookie: cookie },
      params: search,
    });
  }

  getById(cookie: string, id: string) {
    return this.get<Item>(`${this.path}/${encodeURIComponent(id)}`, {
      headers: { Cookie: cookie },
    });
  }

  create(form: Form) {
    return this.post<Item>(this.path, form, FORM);
  }

  update(id: number, form: Form) {
    return this.put<Item>(`${this.path}/${id}`, form, FORM);
  }

  remove(id: number) {
    return this.delete<void>(`${this.path}/${id}`, FORM);
  }
}

export const adminEditionsApi = new AdminApi<
  EditionForm,
  AdminEdition,
  Schemas['AdminEditionPageDto']
>('/admin/editions');
export const adminSeriesApi = new AdminApi<
  SeriesForm,
  AdminSeries,
  AdminSeriesListItem[]
>('/admin/series');
export const adminPublishersApi = new AdminApi<
  PublisherForm,
  AdminPublisher,
  AdminPublisherListItem[]
>('/admin/publishers');
export const adminAuthorsApi = new AdminApi<
  AuthorForm,
  AdminAuthor,
  AdminAuthor[]
>('/admin/authors');

class AdminWorksApi extends ApiBase {
  find(q: string) {
    return this.get<AdminWork[]>('/admin/works', { params: { q } });
  }
}

export const adminWorksApi = new AdminWorksApi();
