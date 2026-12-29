import { ApiBase, type Schemas } from './api-base';
import type { Shelf } from './shelves';

export type Profile = Schemas['ProfileDto'];
export type ShelfSeries = Schemas['ShelfSeriesDto'];
export type Spine = Schemas['SpineDto'];

class ProfilesApi extends ApiBase {
  getShelf(slug: string, shelf: Shelf, page?: string, timeoutMs?: number) {
    return this.get<Profile>(
      `/users/${encodeURIComponent(slug)}/shelves/${shelf}`,
      { timeoutMs, params: { page } },
    );
  }
}

export const profilesApi = new ProfilesApi();
