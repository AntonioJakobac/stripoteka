import { getTranslations } from 'next-intl/server';
import { Container } from '@/components/container';
import { Hero } from '@/components/home/hero';
import { LatestReviews } from '@/components/home/latest-reviews';
import { NewestComics } from '@/components/home/newest-comics';
import { TopRated } from '@/components/home/top-rated';
import { SeriesGrid } from '@/components/series-grid';
import { ClosestSeries } from '@/components/shelves/closest-series';
import { RefreshAfterChange } from '@/components/shelves/refresh-after-change';
import { ownShelf } from '@/lib/own-shelf';
import { pageData } from '@/lib/page-data';
import { getVisitor } from '@/lib/visitor';
import { homeApi } from '@/services/http/home';
import { seriesApi } from '@/services/http/series';

const getHome = pageData(() => homeApi.getAll());
const getAllSeries = pageData(() => seriesApi.getAll());

export default async function HomePage() {
  const [home, series, visitor, own] = await Promise.all([
    getHome(),
    getAllSeries(),
    getVisitor(),
    ownShelf(),
  ]);
  const { newest, topRated, reviews } = home;
  const closest = own?.closest ?? [];
  const t = await getTranslations('Home');

  return (
    <>
      <RefreshAfterChange asOf={Math.min(home.asOf, own?.asOf ?? Infinity)} />
      <Hero visitor={visitor} own={own} />
      {newest.length > 0 && <NewestComics newest={newest} />}
      {closest.length + topRated.length > 0 && (
        <Container className="flex flex-wrap gap-x-14 gap-y-9 pt-13">
          {closest.length > 0 && <ClosestSeries closest={closest} />}
          {topRated.length > 0 && <TopRated topRated={topRated} />}
        </Container>
      )}
      {reviews.length > 0 && (
        <div className="pt-13">
          <LatestReviews reviews={reviews} />
        </div>
      )}
      <section id="serijali" aria-labelledby="all-series">
        <Container className="pt-13 pb-14">
          <h2
            id="all-series"
            className="mb-6 font-extrabold text-[clamp(26px,3vw,38px)] leading-[1.15]"
          >
            {t('allSeries')}
          </h2>
          {series.length > 0 ? (
            <SeriesGrid series={series} />
          ) : (
            <p>{t('empty')}</p>
          )}
        </Container>
      </section>
    </>
  );
}
