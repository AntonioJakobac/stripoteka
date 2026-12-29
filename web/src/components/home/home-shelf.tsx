import { useTranslations } from 'next-intl';
import { SeriesSpines } from '@/components/shelves/series-spines';
import type { ShelfSeries } from '@/services/http/profiles';

const MAX_SERIES = 5;
const AFTER_SHELF = 'posle-police';

/** One shelf that scrolls inside itself. */
export function HomeShelf({ series }: { series: ShelfSeries[] }) {
  const t = useTranslations('Home');
  const profile = useTranslations('Profile');

  return (
    <div className="relative mt-7 text-ink">
      <a
        href={`#${AFTER_SHELF}`}
        className="sr-only z-10 bg-white px-4 leading-11 font-extrabold focus:not-sr-only focus:absolute focus:top-3 focus:left-3"
      >
        {t('skipShelf')}
      </a>
      <div className="border-[13px] border-walnut-dark bg-sand">
        <div className="overflow-x-auto [scrollbar-width:thin]">
          <ul className="flex w-max pt-3">
            {series.slice(0, MAX_SERIES).map((item) => (
              <li key={item.id}>
                <SeriesSpines series={item} gapLabel={profile('gapOwned')} />
              </li>
            ))}
          </ul>
        </div>
      </div>
      <div id={AFTER_SHELF} tabIndex={-1} />
    </div>
  );
}
