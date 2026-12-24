/** What all readers together think of a story. */
export class RatingSummaryDto {
  /** Already rounded to one decimal. Missing without ratings. */
  average: number | null;
  count: number;
}

/** What the signed-in user thinks of a story. */
export class OwnRatingDto {
  /** Just before the rating was read, in milliseconds. Tells the site which of two answers is newer. */
  asOf: number;
  /** Editions with the same work share the rating. */
  workId: number;
  value: number | null;
  review: string | null;
  rating: RatingSummaryDto;
}
