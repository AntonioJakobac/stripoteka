import { AdminCoverDto } from '../covers/covers.dto.js';
import { AdminSeriesListItemDto } from '../series/admin-series.dto.js';
import { EditionAuthorDto } from './editions.dto.js';

export class AdminEditionListItemDto {
  id: number;
  slug: string;
  title: string;
  number: number | null;
  year: number | null;
  series: AdminSeriesListItemDto;
}

export class AdminEditionPageDto {
  items: AdminEditionListItemDto[];
  /** How many editions match the search, on all pages. */
  total: number;
  page: number;
  lastPage: number;
}

export class EditionWorkDto {
  id: number;
  title: string;
  year: number | null;
  description: string | null;
  /** A change of the story shows on all of these. */
  editionCount: number;
}

export class AdminEditionDto extends AdminEditionListItemDto {
  pageCount: number | null;
  authors: EditionAuthorDto[];
  cover: AdminCoverDto | null;
  work: EditionWorkDto;
}

export class WorkEditionDto {
  title: string;
  number: number | null;
  seriesName: string;
}

export class AdminWorkDto {
  id: number;
  title: string;
  year: number | null;
  editions: WorkEditionDto[];
}
