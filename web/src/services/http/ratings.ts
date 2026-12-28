import { ApiBase, FORM, onServer, type Schemas } from './api-base';

export type RatingSummary = Schemas['RatingSummaryDto'];
export type OwnRating = Schemas['OwnRatingDto'];

/** What the signed-in user thinks of the story of an edition. Every answer is the whole new state. */
class RatingsApi extends ApiBase {
  /** The browser sends the cookie by itself. */
  getOwn(editionId: number, cookie?: string) {
    return this.get<OwnRating>(
      `/me/ratings/${editionId}`,
      cookie === undefined ? undefined : onServer(cookie),
    );
  }

  setValue(editionId: number, value: number) {
    return this.put<OwnRating>(`/me/ratings/${editionId}`, { value }, FORM);
  }

  /** Without the consent, the server refuses when there is a review. */
  remove(editionId: number, withReview: boolean) {
    return this.delete<OwnRating>(`/me/ratings/${editionId}`, {
      ...FORM,
      params: { withReview: withReview ? 'true' : undefined },
    });
  }

  setReview(editionId: number, review: string) {
    return this.put<OwnRating>(
      `/me/ratings/${editionId}/review`,
      { review },
      FORM,
    );
  }

  removeReview(editionId: number) {
    return this.delete<OwnRating>(`/me/ratings/${editionId}/review`, FORM);
  }
}

export const ratingsApi = new RatingsApi();
