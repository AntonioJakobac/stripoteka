import Link from 'next/link';
import { useTranslations } from 'next-intl';
import type { KnownShelves } from '@/lib/known-shelves';
import type { Series } from '@/services/http/series';
import { OwnButton } from './own-button';
import { OwnedCount } from './owned-count';

type Props = {
  editions: Series['editions'];
  /** Missing when there is nobody to show the buttons to. */
  known?: KnownShelves;
  /** The address of this page. */
  path: string;
};

export function EditionList({ editions, known, path }: Props) {
  const common = useTranslations('Common');
  const numbered = editions.filter(({ number }) => number !== null);

  return (
    <>
      {known && numbered.length > 0 && (
        <OwnedCount editionIds={numbered.map(({ id }) => id)} known={known} />
      )}
      <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,330px),1fr))] gap-3">
        {editions.map(({ id, slug, number, title, year }) => (
          <li
            key={slug}
            className="flex flex-wrap items-center rounded-row border border-line bg-white *:[[role=alert]]:px-4 *:[[role=alert]]:pb-3"
          >
            <Link
              href={`/strip/${slug}`}
              className="flex min-h-18 min-w-0 flex-1 items-center gap-3.5 self-stretch px-4 py-3 no-underline"
            >
              {number !== null && (
                <span className="min-w-12 flex-none text-center font-extrabold text-[26px] text-petrol">
                  {number}
                </span>
              )}
              <span className="min-w-0 leading-tight">
                <span className="font-extrabold">{title}</span>
                {year !== null && (
                  <span className="block text-[15px]">
                    {common('year', { year })}
                  </span>
                )}
              </span>
            </Link>
            {known && (
              <OwnButton
                editionId={id}
                title={title}
                known={known}
                back={path}
              />
            )}
          </li>
        ))}
      </ul>
    </>
  );
}
