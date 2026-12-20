/** How the admin pages call each kind of record, and where they are. */
export type RecordKind = {
  /** The forms are under it: `/novi` and `/<id>`. */
  path: string;
  listPath: string;
  list: string;
  newOne: string;
  /** In the accusative: „Sačuvaj izdavača“. */
  one: string;
};

export const EDITION_RECORDS: RecordKind = {
  path: '/admin/stripovi',
  listPath: '/admin',
  list: 'Stripovi',
  newOne: 'Novi strip',
  one: 'strip',
};

export const SERIES_RECORDS: RecordKind = {
  path: '/admin/serijali',
  listPath: '/admin/serijali',
  list: 'Serijali',
  newOne: 'Novi serijal',
  one: 'serijal',
};

export const PUBLISHER_RECORDS: RecordKind = {
  path: '/admin/izdavaci',
  listPath: '/admin/izdavaci',
  list: 'Izdavači',
  newOne: 'Novi izdavač',
  one: 'izdavača',
};

export const AUTHOR_RECORDS: RecordKind = {
  path: '/admin/autori',
  listPath: '/admin/autori',
  list: 'Autori',
  newOne: 'Novi autor',
  one: 'autora',
};
