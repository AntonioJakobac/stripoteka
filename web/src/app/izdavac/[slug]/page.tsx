import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { Container } from '@/components/container';
import { PublisherHeader } from '@/components/publisher/publisher-header';
import { SeriesGrid } from '@/components/series-grid';
import { pageDataBySlug } from '@/lib/page-data';
import { publishersApi } from '@/services/http/publishers';

const getPublisher = pageDataBySlug((slug: string) =>
  publishersApi.getBySlug(slug),
);

export async function generateMetadata({
  params,
}: PageProps<'/izdavac/[slug]'>): Promise<Metadata> {
  const { name, description, series } = await getPublisher((await params).slug);
  const t = await getTranslations('Publisher');
  return {
    title: name,
    description:
      description ?? t('description', { name, count: series.length }),
  };
}

export default async function PublisherPage({
  params,
}: PageProps<'/izdavac/[slug]'>) {
  const publisher = await getPublisher((await params).slug);
  const t = await getTranslations('Publisher');
  const common = await getTranslations('Common');

  return (
    <>
      <PublisherHeader publisher={publisher} />
      <Container className="py-12">
        <h2 className="mb-6 font-extrabold text-[clamp(26px,3vw,38px)] leading-tight">
          {common('series')}
        </h2>
        {publisher.series.length > 0 ? (
          <SeriesGrid series={publisher.series} />
        ) : (
          <p>{t('empty')}</p>
        )}
      </Container>
    </>
  );
}
