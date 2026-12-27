/** Where the admin pages of each kind of record are. */
export type RecordKind = {
  /** Its texts are in messages/sr.json, under `Records`. */
  id: 'edition' | 'series' | 'publisher' | 'author';
  /** The forms are under it: `/novi` and `/<id>`. */
  path: string;
  listPath: string;
};

export const EDITION_RECORDS: RecordKind = {
  id: 'edition',
  path: '/admin/stripovi',
  listPath: '/admin',
};

export const SERIES_RECORDS: RecordKind = {
  id: 'series',
  path: '/admin/serijali',
  listPath: '/admin/serijali',
};

export const PUBLISHER_RECORDS: RecordKind = {
  id: 'publisher',
  path: '/admin/izdavaci',
  listPath: '/admin/izdavaci',
};

export const AUTHOR_RECORDS: RecordKind = {
  id: 'author',
  path: '/admin/autori',
  listPath: '/admin/autori',
};
