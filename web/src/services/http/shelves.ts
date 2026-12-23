import { ApiBase, FORM, type Schemas } from './api-base';

export type DatedShelves = Schemas['DatedShelvesDto'];
export type Shelves = Omit<DatedShelves, 'asOf'>;
export type EditionShelves = Schemas['EditionShelvesDto'];
export type Shelf = keyof Shelves;

/** For pages made on the server, which have to pass on the visitor's cookie. */
const onServer = (cookie: string) => ({
  timeoutMs: 2000,
  headers: { Cookie: cookie },
});

class ShelvesApi extends ApiBase {
  /** The browser sends the cookie by itself. */
  getForEdition(editionId: number, cookie?: string) {
    return this.get<DatedShelves>(
      `/me/shelves/editions/${editionId}`,
      cookie === undefined ? undefined : onServer(cookie),
    );
  }

  /** Only the editions that are on some shelf. */
  getForSeries(cookie: string, seriesId: number) {
    return this.get<EditionShelves[]>(
      `/me/shelves/series/${seriesId}`,
      onServer(cookie),
    );
  }

  add(shelf: Shelf, editionId: number) {
    return this.put<DatedShelves>(
      `/me/shelves/${shelf}/${editionId}`,
      undefined,
      FORM,
    );
  }

  remove(shelf: Shelf, editionId: number) {
    return this.delete<DatedShelves>(`/me/shelves/${shelf}/${editionId}`, FORM);
  }
}

export const shelvesApi = new ShelvesApi();
