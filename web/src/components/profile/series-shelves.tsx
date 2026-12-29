import { SeriesSpines } from '@/components/shelves/series-spines';
import type { ShelfSeries } from '@/services/http/profiles';

type Props = { series: ShelfSeries[]; gapLabel: string };

/** Short series share a shelf. A long one scrolls inside its own. */
export function SeriesShelves({ series, gapLabel }: Props) {
  return (
    <ul className="flex flex-wrap gap-y-6">
      {series.map((item) => (
        <li key={item.id} className="max-w-full min-w-0 flex-auto">
          <div className="overflow-x-auto [scrollbar-width:thin]">
            <SeriesSpines series={item} gapLabel={gapLabel} />
          </div>
          <div aria-hidden="true" className="h-5 bg-walnut" />
        </li>
      ))}
    </ul>
  );
}
