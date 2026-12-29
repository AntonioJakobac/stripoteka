import { RatingSummaryDto } from '../ratings/ratings.dto.js';
import { ReviewDto } from '../ratings/reviews.dto.js';
import { WantedEditionDto } from '../shelves/profile.dto.js';

export class NewestEditionDto extends WantedEditionDto {
  publisherName: string;
}

/** Shown as the oldest edition of the story, because the rating belongs to the story. */
export class TopRatedEditionDto extends WantedEditionDto {
  rating: RatingSummaryDto;
}

export class ReviewedEditionDto {
  slug: string;
  title: string;
  number: number | null;
  seriesName: string;
}

export class HomeReviewDto extends ReviewDto {
  /** The oldest edition of the story. */
  edition: ReviewedEditionDto;
}

export class HomeDto {
  /** Just before everything was read, in milliseconds. */
  asOf: number;
  /** The newest comics, at most five and one per series. */
  newest: NewestEditionDto[];
  /** The best rated stories, at most four. */
  topRated: TopRatedEditionDto[];
  /** The newest reviews, at most three and one per reader. */
  reviews: HomeReviewDto[];
}
