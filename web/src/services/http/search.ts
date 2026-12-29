import { ApiBase, type Schemas } from './api-base';

export type FoundEdition = Schemas['FoundEditionDto'];
export type SearchPage = Schemas['SearchPageDto'];

export type SearchSort = 'rating' | 'year';

class SearchApi extends ApiBase {
  find(q: string, page?: string, sort?: SearchSort) {
    return this.get<SearchPage>('/search', { params: { q, page, sort } });
  }
}

export const searchApi = new SearchApi();
