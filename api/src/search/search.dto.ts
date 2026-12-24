import { LinkDto } from '../common/link.dto.js';
import { CoverDto } from '../covers/covers.dto.js';
import { EditionAuthorDto } from '../editions/editions.dto.js';
import { RatingSummaryDto } from '../ratings/ratings.dto.js';

export class FoundEditionDto {
  slug: string;
  title: string;
  number: number | null;
  year: number | null;
  cover: CoverDto | null;
  series: LinkDto;
  publisher: LinkDto;
  authors: EditionAuthorDto[];
  rating: RatingSummaryDto;
}

export class SearchPageDto {
  items: FoundEditionDto[];
  /** How many editions were found, on all pages. */
  total: number;
  page: number;
  lastPage: number;
  /** Nothing matches exactly, so these are found with one mistake allowed in a word. */
  isGuess: boolean;
}
