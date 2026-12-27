import type { Metadata } from 'next';
import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { Container } from '@/components/container';
import { Fact } from '@/components/fact';
import { EditionList } from '@/components/series/edition-list';
import { SeriesHeader } from '@/components/series/series-header';
import { shelvesOfSeries } from '@/lib/known-shelves';
import { pageDataBySlug } from '@/lib/page-data';
import { seriesApi } from '@/services/http/series';

const getSeries = pageDataBySlug((slug: string) => seriesApi.getBySlug(slug));

export async function generateMetadata({
  params,
}: PageProps<'/serijal/[slug]'>): Promise<Metadata> {
  const { name, description, publisher, editions } = await getSeries(
    (await params).slug,
  );
  const t = await getTranslations('Series');
  return {
    title: name,
    description:
      description ??
      t('description', {
        name,
        count: editions.length,
        publisher: publisher.name,
      }),
  };
}

export default async function SeriesPage({
  params,
}: PageProps<'/serijal/[slug]'>) {
  const series = await getSeries((await params).slug);
  const { id, slug, finished, publisher, editions } = series;
  const known = await shelvesOfSeries(id);
  const t = await getTranslations('Series');
  const common = await getTranslations('Common');

  return (
    <>
      <SeriesHeader series={series} />
      <Container className="flex flex-wrap items-start gap-x-14 gap-y-10 pt-8 pb-14">
        <section className="min-w-0 flex-[999_1_min(100%,560px)]">
          <h2 className="mb-5 font-extrabold text-[clamp(26px,3vw,36px)] leading-tight">
            {t('editions')}
          </h2>
          {editions.length > 0 ? (
            <EditionList
              editions={editions}
              known={known}
              path={`/serijal/${slug}`}
            />
          ) : (
            <p>{t('empty')}</p>
          )}
        </section>
        <dl className="grid flex-[1_1_290px] gap-3 rounded-card border border-line bg-sand p-6">
          <Fact label={common('publisher')}>
            <Link href={`/izdavac/${publisher.slug}`}>{publisher.name}</Link>
          </Fact>
          <Fact label={t('status')}>
            {finished ? t('finished') : t('ongoing')}
          </Fact>
        </dl>
      </Container>
    </>
  );
}
