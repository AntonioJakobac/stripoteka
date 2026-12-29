import Link from 'next/link';
import { useTranslations } from 'next-intl';
import type { ShelfSeries, Spine } from '@/services/http/profiles';

/** Not yellow, which is for ratings, and not red, which is for errors. */
const COLORS = [
  'border-ink bg-petrol text-white hover:text-white',
  'border-ink bg-walnut-dark text-white hover:text-white',
  'border-ink bg-paper text-ink',
  'border-field bg-ink text-white hover:text-white',
  'border-ink bg-walnut text-white hover:text-white',
];
const GAP = 'border-dashed border-ink text-ink';
const HEIGHTS = ['h-[214px]', 'h-[200px]', 'h-[208px]', 'h-[192px]'];

type Props = {
  series: ShelfSeries;
  spine: Spine;
  /** What a dashed spine means on this shelf. */
  gapLabel: string;
};

export function ShelfSpine({ series, spine, gapLabel }: Props) {
  const t = useTranslations('Profile');
  const common = useTranslations('Common');
  const { onShelf, number, lastNumber, count, slug, title } = spine;
  const joined = slug === null;
  const range =
    number !== null && lastNumber !== null
      ? t('range', { from: number, to: lastNumber })
      : '';
  const comics = common('comicCount', { count });
  const text = joined ? range : number === null ? title : series.name;
  const label = [
    joined
      ? `${series.name} ${range}, ${comics}`
      : `${series.name}${number === null ? '' : ` ${number}`}, ${title}`,
    onShelf ? t('onShelf') : gapLabel,
  ].join(', ');

  return (
    // A long shelf has hundreds of links, so they are not loaded ahead.
    <Link
      prefetch={false}
      href={joined ? `/serijal/${series.slug}` : `/strip/${slug}`}
      aria-label={label}
      title={label}
      className={`flex flex-col items-center justify-between overflow-hidden border-2 pt-3 pb-1.5 font-spine leading-none font-extrabold no-underline transition-transform duration-150 hover:-translate-y-2 focus-visible:-outline-offset-4 motion-reduce:transition-none ${joined ? 'w-16' : 'w-11.5'} ${HEIGHTS[series.id % HEIGHTS.length]} ${onShelf ? COLORS[series.id % COLORS.length] : GAP}`}
    >
      <span className="min-h-0 flex-1 rotate-180 truncate text-right text-[19px] [writing-mode:vertical-rl]">
        {text}
        {joined && <span className="block text-base">{comics}</span>}
      </span>
      {!joined && number !== null && (
        <span className="mt-2 text-lg leading-none">{number}</span>
      )}
    </Link>
  );
}
