import { SeriesSummaryDto } from '../series/series.dto.js';

export class PublisherDto {
  id: number;
  slug: string;
  name: string;
  website: string | null;
  description: string | null;
  series: SeriesSummaryDto[];
}
