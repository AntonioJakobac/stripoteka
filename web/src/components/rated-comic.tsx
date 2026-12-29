import Link from 'next/link';
import type { ReactNode } from 'react';
import type { Cover as CoverData } from '@/services/http/editions';
import { Burst } from './burst';
import { Cover } from './cover';
import { IssueLine } from './issue-line';

type Props = {
  edition: {
    slug: string;
    title: string;
    number: number | null;
    seriesName: string;
    cover: CoverData | null;
  };
  rating: string;
  /** The rating for a screen reader. */
  ratingLabel: string;
  /** Stands under the title. */
  children?: ReactNode;
};

/** One row of a list of rated comics. */
export function RatedComic({ edition, rating, ratingLabel, children }: Props) {
  const { slug, title, number, seriesName, cover } = edition;

  return (
    <li className="relative flex items-center gap-4.5 border-t border-line py-3.5">
      <div className="w-15 flex-none">
        <Cover cover={cover} title={title} alt="" sizes="60px" cropped />
      </div>
      <div className="min-w-0 flex-1 leading-snug wrap-anywhere">
        <IssueLine seriesName={seriesName} number={number} />
        {/* The whole row opens the comic, but the rest is not a part of the link's name. */}
        <Link
          href={`/strip/${slug}`}
          className="text-lg font-extrabold text-ink no-underline after:absolute after:inset-0"
        >
          {title}
        </Link>
        {children}
      </div>
      <div className="w-17 flex-none">
        <span className="sr-only">{ratingLabel}</span>
        <div aria-hidden="true">
          <Burst value={rating} />
        </div>
      </div>
    </li>
  );
}
