import { useTranslations } from 'next-intl';
import { RatedComic } from '@/components/rated-comic';
import type { Profile } from '@/services/http/profiles';

export function LastRatings({ lastRatings }: Pick<Profile, 'lastRatings'>) {
  const t = useTranslations('Profile');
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
        {lastRatings.map(({ value, review, ...edition }) => (
          <RatedComic
            key={edition.slug}
            edition={edition}
            rating={String(value)}
            ratingLabel={rating('label', { value })}
          >
            {review !== null && (
              <p dir="auto" className="line-clamp-3">
                {t('review', { review })}
              </p>
            )}
          </RatedComic>
        ))}
      </ol>
    </section>
  );
}
