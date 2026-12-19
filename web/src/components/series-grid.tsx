import Link from 'next/link';
import { countOf, ISSUE } from '@/lib/plural';
import type { SeriesSummary } from '@/services/http/series';
import { BlankCover } from './blank-cover';
import { buttonClass } from './button-class';

type Props = { series: (SeriesSummary & { publisher?: { name: string } })[] };

export function SeriesGrid({ series }: Props) {
  return (
    <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,330px),1fr))] gap-6">
      {series.map(({ slug, name, finished, editionCount, publisher }) => (
        <li
          key={slug}
          className="group relative flex flex-col justify-between gap-5 rounded-card border-3 border-ink bg-white p-5"
        >
          <div className="flex items-start gap-5">
            <div className="w-28 flex-none shadow-[5px_5px_0_var(--color-ink)]">
              <BlankCover title={name} />
            </div>
            <div className="min-w-0 flex-1">
              <h3 className="mb-2 font-title text-[22px] leading-tight">
                {/* The link covers the whole card, so a tap anywhere opens it. */}
                <Link
                  href={`/serijal/${slug}`}
                  className="no-underline after:absolute after:inset-0 after:rounded-card"
                >
                  {name}
                </Link>
              </h3>
              <span
                className={`inline-block rounded-full border-2 border-ink px-3 text-[15px] leading-7 font-extrabold ${finished ? 'bg-petrol text-white' : 'bg-lamp'}`}
              >
                {finished ? 'Završen' : 'Izlazi'}
              </span>
              {publisher && <p className="mt-2">{publisher.name}</p>}
            </div>
          </div>
          <div className="flex items-center justify-between gap-3">
            <span className="font-bold">{countOf(editionCount, ISSUE)}</span>
            <span
              aria-hidden
              className={`${buttonClass} pointer-events-none group-hover:-translate-0.5`}
            >
              Otvori serijal
            </span>
          </div>
        </li>
      ))}
    </ul>
  );
}
