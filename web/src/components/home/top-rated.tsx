import { useTranslations } from 'next-intl';
import { RatedComic } from '@/components/rated-comic';
import type { Home } from '@/services/http/home';

export function TopRated({ topRated }: Pick<Home, 'topRated'>) {
  const t = useTranslations('Home');
  const rating = useTranslations('Rating');

  return (
    <section
      aria-labelledby="top-rated"
      className="min-w-0 flex-[1_1_min(100%,390px)]"
    >
      <h2
        id="top-rated"
        className="mb-4 font-extrabold text-[clamp(24px,2.6vw,32px)] leading-tight"
      >
        {t('topRated')}
      </h2>
      <ol>
        {topRated.map(({ rating: { average, count }, ...edition }) => (
          <RatedComic
            key={edition.slug}
            edition={edition}
            rating={rating('average', { average: average! })}
            ratingLabel={rating('averageLabel', { average: average! })}
          >
            <p>{t('ratingCount', { count })}</p>
          </RatedComic>
        ))}
      </ol>
    </section>
  );
}
