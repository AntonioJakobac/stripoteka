import type { ShelfSeries } from '@/services/http/profiles';
import { ShelfSpine } from './shelf-spine';

type Props = {
  series: ShelfSeries;
  /** What a dashed spine means on this shelf. */
  gapLabel: string;
};

export function SeriesSpines({ series, gapLabel }: Props) {
  return (
    <ul aria-label={series.name} className="flex h-58 w-max items-end px-3.5">
      {series.spines.map((spine) => (
        <li
          key={spine.slug ?? `gap-${spine.number}`}
          className="-ml-0.5 flex-none"
        >
          <ShelfSpine series={series} spine={spine} gapLabel={gapLabel} />
        </li>
      ))}
    </ul>
  );
}
