import { ApiBase, type Schemas } from './api-base';

export type SeriesSummary = Schemas['SeriesSummaryDto'];
export type SeriesListItem = Schemas['SeriesListItemDto'];
export type Series = Schemas['SeriesDto'];

class SeriesApi extends ApiBase {
  getAll() {
    return this.get<SeriesListItem[]>('/series');
  }

  getBySlug(slug: string) {
    return this.get<Series>(`/series/${encodeURIComponent(slug)}`);
  }
}

export const seriesApi = new SeriesApi();
