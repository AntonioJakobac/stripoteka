/** How the admin pages call each kind of record, and where its list is. */
export type RecordKind = {
  path: string;
  list: string;
  newOne: string;
  /** In the accusative: „Sačuvaj izdavača“. */
  one: string;
};

export const SERIES_RECORDS: RecordKind = {
  path: '/admin/serijali',
  list: 'Serijali',
  newOne: 'Novi serijal',
  one: 'serijal',
};

export const PUBLISHER_RECORDS: RecordKind = {
  path: '/admin/izdavaci',
  list: 'Izdavači',
  newOne: 'Novi izdavač',
  one: 'izdavača',
};

export const AUTHOR_RECORDS: RecordKind = {
  path: '/admin/autori',
  list: 'Autori',
  newOne: 'Novi autor',
  one: 'autora',
};
