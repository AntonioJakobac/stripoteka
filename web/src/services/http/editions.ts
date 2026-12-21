import { ApiBase, type Schemas } from './api-base';

export type AuthorRole = Schemas['AuthorRole'];
export type EditionAuthor = Schemas['EditionAuthorDto'];
export type Cover = Schemas['CoverDto'];
export type Edition = Schemas['EditionDto'];

class EditionsApi extends ApiBase {
  getBySlug(slug: string) {
    return this.get<Edition>(`/editions/${encodeURIComponent(slug)}`);
  }
}

export const editionsApi = new EditionsApi();
