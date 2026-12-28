import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { Burst } from '@/components/burst';
import { Cover } from '@/components/cover';
import type { Profile } from '@/services/http/profiles';

export function LastRatings({ lastRatings }: Pick<Profile, 'lastRatings'>) {
  const t = useTranslations('Profile');
  const common = useTranslations('Common');
  const rating = useTranslations('Rating');

  return (
    <section
      aria-labelledby="last-ratings"
      className="min-w-0 flex-[999_1_min(100%,480px)]"
    >
      <h2
        id="last-ratings"
        className="mb-4 font-extrabold text-[clamp(24px,2.6vw,32px)] leading-tight"
      >
        {t('lastRatings')}
      </h2>
      <ol>
        {lastRatings.map(
          ({ slug, title, number, seriesName, cover, value, review }) => (
            <li
              key={slug}
              className="relative flex items-center gap-4.5 border-t border-line py-3.5"
            >
              <div className="w-15 flex-none">
                <Cover
                  cover={cover}
                  title={title}
                  alt=""
                  sizes="60px"
                  cropped
                />
              </div>
              <div className="min-w-0 flex-1 leading-snug wrap-anywhere">
                <span className="block text-[15px] font-extrabold text-petrol">
                  {number === null
                    ? seriesName
                    : common('issue', { series: seriesName, number })}
                </span>
                {/* The whole row opens the comic, but the review is not a part of the link's name. */}
                <Link
                  href={`/strip/${slug}`}
                  className="text-lg font-extrabold text-ink no-underline after:absolute after:inset-0"
                >
                  {title}
                </Link>
                {review !== null && (
                  <p dir="auto" className="line-clamp-3">
                    {t('review', { review })}
                  </p>
                )}
              </div>
              <div className="w-17 flex-none">
                <span className="sr-only">{rating('label', { value })}</span>
                <div aria-hidden="true">
                  <Burst value={String(value)} />
                </div>
              </div>
            </li>
          ),
        )}
      </ol>
    </section>
  );
}
