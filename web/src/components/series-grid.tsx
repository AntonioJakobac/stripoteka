import Link from 'next/link';
import { useTranslations } from 'next-intl';
import type { SeriesSummary } from '@/services/http/series';
import { BlankCover } from './blank-cover';
import { buttonClass } from './button-class';

type Props = { series: (SeriesSummary & { publisher?: { name: string } })[] };

export function SeriesGrid({ series }: Props) {
  const t = useTranslations('SeriesCard');

  return (
    <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,330px),1fr))] gap-6">
      {series.map(({ slug, name, finished, editionCount, publisher }) => (
        <li
          key={slug}
          className="group relative flex flex-col justify-between gap-5 rounded-card border border-line bg-white p-5 shadow-card"
        >
          <div className="flex items-start gap-5">
            <div className="w-28 flex-none shadow-cover">
              <BlankCover title={name} />
            </div>
            <div className="min-w-0 flex-1">
              <h3 className="mb-2 font-extrabold text-[22px] leading-tight">
                {/* The link covers the whole card, so a tap anywhere opens it. */}
                <Link
                  href={`/serijal/${slug}`}
                  className="no-underline after:absolute after:inset-0 after:rounded-card"
                >
                  {name}
                </Link>
              </h3>
              <span
                className={`inline-block rounded-control px-3 text-[15px] leading-7 font-extrabold ${finished ? 'bg-petrol text-white' : 'bg-sand'}`}
              >
                {t(finished ? 'finished' : 'ongoing')}
              </span>
              {publisher && <p className="mt-2">{publisher.name}</p>}
            </div>
          </div>
          <div className="flex items-center justify-between gap-3">
            <span className="font-bold">
              {t('editionCount', { count: editionCount })}
            </span>
            <span
              aria-hidden
              className={`${buttonClass} pointer-events-none group-hover:brightness-108`}
            >
              {t('open')}
            </span>
          </div>
        </li>
      ))}
    </ul>
  );
}
