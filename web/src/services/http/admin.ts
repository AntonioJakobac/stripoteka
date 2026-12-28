import type {
  AuthorForm,
  CoverForm,
  EditionForm,
  PublisherForm,
  SeriesForm,
} from '@stripoteka/schemas';
import { ApiBase, FORM, type Schemas } from './api-base';

export type AdminEdition = Schemas['AdminEditionDto'];
export type AdminEditionListItem = Schemas['AdminEditionListItemDto'];
export type AdminCover = Schemas['AdminCoverDto'];
export type AdminWork = Schemas['AdminWorkDto'];
export type AdminSeries = Schemas['AdminSeriesDto'];
export type AdminSeriesListItem = Schemas['AdminSeriesListItemDto'];
export type AdminPublisher = Schemas['AdminPublisherDto'];
export type AdminPublisherListItem = Schemas['AdminPublisherListItemDto'];
export type AdminAuthor = Schemas['AdminAuthorDto'];
export type ImportPreview = Schemas['ImportPreviewDto'];
export type ImportRow = Schemas['ImportRowDto'];
export type ImportResult = Schemas['ImportResultDto'];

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

class AdminReviewsApi extends ApiBase {
  /** `review` is the text that the editor has seen. The server keeps a newer one. */
  remove(id: number, review: string) {
    return this.delete<void>(`/admin/reviews/${id}`, FORM, { review });
  }
}

export const adminReviewsApi = new AdminReviewsApi();

const FILE_TIMEOUT_MS = 60_000;

class AdminCoversApi extends ApiBase {
  /** For an `<img>`. The name is there only so that the browser notices a new image. */
  imagePath(id: number, { name }: AdminCover) {
    return `/api/admin/editions/${id}/cover?name=${name}`;
  }

  /** `image` is a new file, or the name of the one that stays. */
  save(id: number, { source, allowed }: CoverForm, image: File | string) {
    const form = new FormData();
    form.append('source', source);
    form.append('allowed', String(allowed));
    if (typeof image === 'string') {
      form.append('name', image);
    } else {
      form.append('image', image);
    }
    return this.put<AdminCover>(`/admin/editions/${id}/cover`, form, {
      timeoutMs: FILE_TIMEOUT_MS,
    });
  }

  remove(id: number) {
    return this.delete<void>(`/admin/editions/${id}/cover`, FORM);
  }
}

export const adminCoversApi = new AdminCoversApi();

class AdminImportApi extends ApiBase {
  /** Saves nothing, only says what the file would change. */
  preview(file: File) {
    const form = new FormData();
    form.append('file', file);
    return this.post<ImportPreview>('/admin/import/preview', form, {
      timeoutMs: FILE_TIMEOUT_MS,
    });
  }

  save(file: File, fingerprint: string) {
    const form = new FormData();
    form.append('fingerprint', fingerprint);
    form.append('file', file);
    return this.post<ImportResult>('/admin/import', form, {
      timeoutMs: FILE_TIMEOUT_MS,
    });
  }
}

export const adminImportApi = new AdminImportApi();
