import { ApiBase, type Schemas } from './api-base';

export type Publisher = Schemas['PublisherDto'];

class PublishersApi extends ApiBase {
  getBySlug(slug: string) {
    return this.get<Publisher>(`/publishers/${encodeURIComponent(slug)}`);
  }
}

export const publishersApi = new PublishersApi();
