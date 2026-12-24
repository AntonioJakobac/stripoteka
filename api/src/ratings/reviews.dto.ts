export class ReviewDto {
  id: number;
  shelfName: string;
  /** The page address of the profile. */
  slug: string;
  value: number;
  review: string;
}

export class ReviewPageDto {
  items: ReviewDto[];
  page: number;
  lastPage: number;
}
