import { ApiBase, type Schemas } from './api-base';

export type FoundEdition = Schemas['FoundEditionDto'];
export type SearchPage = Schemas['SearchPageDto'];

class SearchApi extends ApiBase {
  find(q: string, page?: string) {
    return this.get<SearchPage>('/search', { params: { q, page } });
  }
}

export const searchApi = new SearchApi();
