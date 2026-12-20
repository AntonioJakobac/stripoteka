import type {
  AuthorForm,
  NewEditionForm,
  PublisherForm,
  SeriesForm,
} from '@stripoteka/schemas';
import { ApiBase, FORM, type Schemas } from './api-base';

export type AdminEdition = Schemas['AdminEditionListItemDto'];
export type AdminSeries = Schemas['AdminSeriesDto'];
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
  NewEditionForm,
  Schemas['AdminEditionDto'],
  Schemas['AdminEditionPageDto']
>('/admin/editions');
export const adminSeriesApi = new AdminApi<
  SeriesForm,
  AdminSeries,
  Schemas['AdminSeriesListItemDto'][]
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
