import type { Metadata } from 'next';
import { Container } from '@/components/container';
import { PublisherHeader } from '@/components/publisher/publisher-header';
import { SeriesGrid } from '@/components/series-grid';
import { pageDataBySlug } from '@/lib/page-data';
import { countOf, SERIES } from '@/lib/plural';
import { publishersApi } from '@/services/http/publishers';

const getPublisher = pageDataBySlug((slug: string) =>
  publishersApi.getBySlug(slug),
);

export async function generateMetadata({
  params,
}: PageProps<'/izdavac/[slug]'>): Promise<Metadata> {
  const { name, description, series } = await getPublisher((await params).slug);
  return {
    title: name,
    description:
      description ??
      `${name}, izdavač stripova. ${countOf(series.length, SERIES)} u katalogu.`,
  };
}

export default async function PublisherPage({
  params,
}: PageProps<'/izdavac/[slug]'>) {
  const publisher = await getPublisher((await params).slug);

  return (
    <>
      <PublisherHeader publisher={publisher} />
      <Container className="py-12">
        <h2 className="mb-6 font-extrabold text-[clamp(26px,3vw,38px)] leading-tight">
          Serijali
        </h2>
        {publisher.series.length > 0 ? (
          <SeriesGrid series={publisher.series} />
        ) : (
          <p>U katalogu još nema serijala ovog izdavača.</p>
        )}
      </Container>
    </>
  );
}
