import { LinkDto } from '../common/link.dto.js';

export class SeriesSummaryDto {
  slug: string;
  name: string;
  finished: boolean;
  editionCount: number;
}

export class SeriesListItemDto extends SeriesSummaryDto {
  publisher: LinkDto;
}

export class SeriesEditionDto {
  id: number;
  slug: string;
  title: string;
  number: number | null;
  year: number | null;
}

export class SeriesDto {
  id: number;
  slug: string;
  name: string;
  description: string | null;
  finished: boolean;
  publisher: LinkDto;
  editions: SeriesEditionDto[];
}
