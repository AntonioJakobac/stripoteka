import type { ShelfSeries } from '@/services/http/profiles';
import { ShelfSpine } from './shelf-spine';

type Props = { series: ShelfSeries[]; gapLabel: string };

/** Short series share a shelf. A long one scrolls inside its own. */
export function SeriesShelves({ series, gapLabel }: Props) {
  return (
    <ul className="flex flex-wrap gap-y-6">
      {series.map((item) => (
        <li key={item.id} className="max-w-full min-w-0 flex-auto">
          <div className="overflow-x-auto [scrollbar-width:thin]">
            <ul
              aria-label={item.name}
              className="flex h-58 w-max items-end px-3.5"
            >
              {item.spines.map((spine) => (
                <li
                  key={spine.slug ?? `gap-${spine.number}`}
                  className="-ml-0.5 flex-none"
                >
                  <ShelfSpine series={item} spine={spine} gapLabel={gapLabel} />
                </li>
              ))}
            </ul>
          </div>
          <div aria-hidden="true" className="h-5 bg-walnut" />
        </li>
      ))}
    </ul>
  );
}
