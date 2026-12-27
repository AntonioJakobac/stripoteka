import { getTranslations } from 'next-intl/server';
import { Container } from '@/components/container';
import { SeriesGrid } from '@/components/series-grid';
import { pageData } from '@/lib/page-data';
import { seriesApi } from '@/services/http/series';

const getAllSeries = pageData(() => seriesApi.getAll());

export default async function HomePage() {
  const series = await getAllSeries();
  const t = await getTranslations('Home');
  const common = await getTranslations('Common');

  return (
    <Container className="pt-12 pb-14">
      <h1 className="font-extrabold text-[clamp(32px,4.2vw,52px)] leading-[1.08]">
        {common('series')}
      </h1>
      <p className="mt-3 mb-8 text-lg">{t('intro')}</p>
      {series.length > 0 ? <SeriesGrid series={series} /> : <p>{t('empty')}</p>}
    </Container>
  );
}
