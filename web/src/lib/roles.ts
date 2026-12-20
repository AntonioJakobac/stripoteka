import type { AuthorRole } from '@/services/http/editions';

/** In the order in which the site shows them. */
export const ROLES: [AuthorRole, string][] = [
  ['WRITER', 'Scenario'],
  ['ARTIST', 'Crtež'],
  ['COLORIST', 'Boja'],
];
