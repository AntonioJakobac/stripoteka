import { EditionForm } from '@stripoteka/schemas';

export type Authors = EditionForm['authors'];
type Role = Authors[number]['role'];

const ROLES = new Map<string, Role>([
  ['scenario', 'WRITER'],
  ['crtež', 'ARTIST'],
  ['crtez', 'ARTIST'],
  ['boja', 'COLORIST'],
]);
const NAMES: Record<Role, string> = {
  WRITER: 'scenario',
  ARTIST: 'crtež',
  COLORIST: 'boja',
};

/**
 * Reads "Vesna Murat:scenario|Damir Lukin:crtež". Undefined when it is written wrong.
 * A second colon is wrong too: it usually means that a comma stands in place of |.
 */
export function readAuthors(cell: string): Authors | undefined {
  const authors: Authors = [];
  for (const part of cell.split('|')) {
    if (part.trim() === '') {
      continue;
    }
    const [, name = '', end = ''] = /^([^:]*):([^:]*)$/s.exec(part) ?? [];
    const role = ROLES.get(end.trim().normalize().toLowerCase());
    if (name.trim() === '' || !role) {
      return undefined;
    }
    authors.push({ name, role });
  }
  return authors;
}

export const writeAuthors = (authors: Authors) =>
  authors.map(({ name, role }) => `${name}:${NAMES[role]}`).join('|');
