import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { Fact } from '@/components/fact';
import { ROLES } from '@/lib/roles';
import type {
  AuthorRole,
  Edition,
  EditionAuthor,
} from '@/services/http/editions';

const namesByRole = (authors: EditionAuthor[], role: AuthorRole) =>
  authors
    .filter((author) => author.role === role)
    .map(({ name }) => name)
    .join(', ');

export function EditionFacts({ edition }: { edition: Edition }) {
  const t = useTranslations('Edition');
  const common = useTranslations('Common');
  const roleName = useTranslations('Roles');
  const { authors, publisher, year, pageCount } = edition;

  return (
    <dl className="mt-7 grid grid-cols-[repeat(auto-fit,minmax(min(40%,170px),1fr))] gap-6 border-t border-line pt-3">
      {ROLES.map((role) => {
        const names = namesByRole(authors, role);
        return (
          names && (
            <Fact key={role} label={roleName(role)}>
              {names}
            </Fact>
          )
        );
      })}
      <Fact label={common('publisher')}>
        <Link href={`/izdavac/${publisher.slug}`}>{publisher.name}</Link>
      </Fact>
      {year !== null && (
        <Fact label={common('yearLabel')}>{common('year', { year })}</Fact>
      )}
      {pageCount !== null && <Fact label={t('pageCount')}>{pageCount}</Fact>}
    </dl>
  );
}
