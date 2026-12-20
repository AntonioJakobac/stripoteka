class SeriesPublisherDto {
  id: number;
  name: string;
}

export class AdminSeriesListItemDto {
  id: number;
  name: string;
  publisher: SeriesPublisherDto;
}

export class AdminSeriesDto extends AdminSeriesListItemDto {
  slug: string;
  altNames: string[];
  description: string | null;
  finished: boolean;
}
