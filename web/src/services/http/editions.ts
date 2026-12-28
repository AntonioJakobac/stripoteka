import { ApiBase, type Schemas } from './api-base';

export type AuthorRole = Schemas['AuthorRole'];
export type EditionAuthor = Schemas['EditionAuthorDto'];
export type Cover = Schemas['CoverDto'];
export type Edition = Schemas['EditionDto'];
export type Review = Schemas['ReviewDto'];
export type ReviewPage = Schemas['ReviewPageDto'];

class EditionsApi extends ApiBase {
  getBySlug(slug: string) {
    return this.get<Edition>(`/editions/${encodeURIComponent(slug)}`);
  }

  /** `except` is the address of the profile whose review is left out. */
  getReviews(slug: string, page?: string, except?: string) {
    return this.get<ReviewPage>(
      `/editions/${encodeURIComponent(slug)}/reviews`,
      { timeoutMs: 2000, params: { page, except } },
    );
  }
}

export const editionsApi = new EditionsApi();
