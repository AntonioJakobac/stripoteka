import Link from 'next/link';
import { Fact } from '@/components/fact';
import type {
  AuthorRole,
  Edition,
  EditionAuthor,
} from '@/services/http/editions';

const ROLES: [AuthorRole, string][] = [
  ['WRITER', 'Scenario'],
  ['ARTIST', 'Crtež'],
  ['COLORIST', 'Boja'],
];

const namesByRole = (authors: EditionAuthor[], role: AuthorRole) =>
  authors
    .filter((author) => author.role === role)
    .map(({ name }) => name)
    .join(', ');

export function EditionFacts({ edition }: { edition: Edition }) {
  const { authors, publisher, year, pageCount } = edition;

  return (
    <dl className="mt-7 grid grid-cols-[repeat(auto-fit,minmax(min(40%,170px),1fr))] gap-6 border-t-3 border-ink pt-3">
      {ROLES.map(([role, label]) => {
        const names = namesByRole(authors, role);
        return (
          names && (
            <Fact key={role} label={label}>
              {names}
            </Fact>
          )
        );
      })}
      <Fact label="Izdavač">
        <Link href={`/izdavac/${publisher.slug}`}>{publisher.name}</Link>
      </Fact>
      {year !== null && <Fact label="Godina">{year}.</Fact>}
      {pageCount !== null && <Fact label="Strana">{pageCount}</Fact>}
    </dl>
  );
}
