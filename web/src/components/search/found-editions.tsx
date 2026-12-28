import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { Burst } from '@/components/burst';
import { Cover } from '@/components/cover';
import type { FoundEdition } from '@/services/http/search';

export function FoundEditions({ editions }: { editions: FoundEdition[] }) {
  return (
    <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,340px),1fr))] gap-4">
      {editions.map((edition) => (
        <li key={edition.slug}>
          <FoundEditionCard {...edition} />
        </li>
      ))}
    </ul>
  );
}

function FoundEditionCard({
  slug,
  title,
  number,
  year,
  cover,
  series,
  publisher,
  authors,
  rating: { average },
}: FoundEdition) {
  const common = useTranslations('Common');
  const t = useTranslations('Rating');
  // One person can have two roles.
  const names = [...new Set(authors.map(({ name }) => name))];

  return (
    <Link
      href={`/strip/${slug}`}
      className="flex h-full items-start gap-4 rounded-row border border-line bg-white p-3.5 no-underline"
    >
      <div className="w-23 flex-none">
        <Cover cover={cover} title={title} alt="" sizes="92px" cropped />
      </div>
      <div className="min-w-0 flex-1 leading-snug">
        <span className="block text-[15px] font-extrabold text-petrol">
          {number === null
            ? series.name
            : common('issue', { series: series.name, number })}
        </span>
        <span className="mt-0.5 mb-1.5 block text-xl leading-tight font-extrabold">
          {title}
        </span>
        <span className="block font-bold">
          {year === null
            ? publisher.name
            : common('publisherAndYear', { publisher: publisher.name, year })}
        </span>
        {names.length > 0 && (
          <span className="block text-[15px]">{names.join(', ')}</span>
        )}
      </div>
      {average !== null && (
        <div className="w-14.5 flex-none">
          <span className="sr-only">{t('averageLabel', { average })}</span>
          <div aria-hidden="true">
            <Burst value={t('average', { average })} />
          </div>
        </div>
      )}
    </Link>
  );
}
