import { CoverDto } from '../covers/covers.dto.js';

export class ShelfCountsDto {
  owned: number;
  read: number;
  wanted: number;
}

/** One comic on a shelf, or a gap. */
export class SpineDto {
  /** False for a gap: not owned, or on the shelf of read comics, owned but not read. */
  onShelf: boolean;
  number: number | null;
  /** The last number of a long gap that is joined into one spine. */
  lastNumber: number | null;
  /** How many comics the spine stands for. A joined gap may skip some numbers, so they do not tell. */
  count: number;
  /** Missing on a joined gap, which stands for more editions. */
  slug: string | null;
  title: string | null;
}

export class SeriesProgressDto {
  id: number;
  slug: string;
  name: string;
  /** Only editions with a number count, here and in `total`. */
  owned: number;
  total: number;
}

export class ShelfSeriesDto extends SeriesProgressDto {
  spines: SpineDto[];
}

export class WantedEditionDto {
  slug: string;
  title: string;
  number: number | null;
  seriesName: string;
  cover: CoverDto | null;
}

/** Shown as the oldest edition of the story, because the rating belongs to the story. */
export class RatedEditionDto extends WantedEditionDto {
  value: number;
  review: string | null;
}

export class ProfileDto {
  /** Just before the shelves were read, in milliseconds. */
  asOf: number;
  shelfName: string;
  slug: string;
  /** The month of joining, like "2026-03". */
  memberSince: string;
  counts: ShelfCountsDto;
  /** How many owned comics are not read. */
  unread: number;
  /** The series on this page of the shelf. Empty for wanted comics. */
  series: ShelfSeriesDto[];
  /** The comics on this page of the shelf. Only for wanted comics. */
  editions: WantedEditionDto[];
  page: number;
  lastPage: number;
  /** The series with the least missing, at most three. */
  closest: SeriesProgressDto[];
  /** The ratings that the user changed last, at most three. */
  lastRatings: RatedEditionDto[];
}
