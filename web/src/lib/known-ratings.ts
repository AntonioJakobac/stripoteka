import { editionsApi, type ReviewPage } from '@/services/http/editions';
import { type OwnRating, ratingsApi } from '@/services/http/ratings';
import { getSessionCookie, getVisitor } from './visitor';

/** Nothing for guests, and nothing when the API did not clearly say. */
export async function ownRatingOf(
  editionId: number,
): Promise<OwnRating | undefined> {
  const cookie = await getSessionCookie();
  if (!cookie) {
    return undefined;
  }
  const [visitor, own] = await Promise.all([
    getVisitor(),
    ratingsApi.getOwn(editionId, cookie).catch(() => undefined),
  ]);
  const isClear =
    typeof visitor === 'object' &&
    typeof own?.asOf === 'number' &&
    typeof own.workId === 'number' &&
    typeof own.rating?.count === 'number';
  return isClear ? own : undefined;
}

/** Undefined when the API did not send them, because the rest of the page works without them. */
export async function reviewsOf(
  slug: string,
  page: string | undefined,
  own: OwnRating | undefined,
): Promise<ReviewPage | undefined> {
  const visitor = await getVisitor();
  // The visitor's own review has its own place, but only when we know what it is.
  const except = own && typeof visitor === 'object' ? visitor.slug : undefined;
  const reviews = await editionsApi
    .getReviews(slug, page, except)
    .catch(() => undefined);
  return Array.isArray(reviews?.items) ? reviews : undefined;
}
