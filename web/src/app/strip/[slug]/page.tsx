import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { Container } from '@/components/container';
import { EditionHeader } from '@/components/edition/edition-header';
import { OtherEditions } from '@/components/edition/other-editions';
import { Reviews } from '@/components/reviews/reviews';
import { ownRatingOf, reviewsOf } from '@/lib/known-ratings';
import { shelvesOfEdition } from '@/lib/known-shelves';
import { pageDataBySlug } from '@/lib/page-data';
import { pageFrom } from '@/lib/search-query';
import { editionsApi } from '@/services/http/editions';

const getEdition = pageDataBySlug((slug: string) =>
  editionsApi.getBySlug(slug),
);

export async function generateMetadata({
  params,
}: PageProps<'/strip/[slug]'>): Promise<Metadata> {
  const { title, number, series, publisher, description } = await getEdition(
    (await params).slug,
  );
  const issue = number === null ? series.name : `${series.name} ${number}`;
  const t = await getTranslations('Edition');
  return {
    title: `${title}, ${issue}`,
    description:
      description ??
      t('description', { title, issue, publisher: publisher.name }),
  };
}

export default async function EditionPage({
  params,
  searchParams,
}: PageProps<'/strip/[slug]'>) {
  const edition = await getEdition((await params).slug);
  const { id, slug, otherEditions } = edition;
  const { utisci } = await searchParams;
  const [known, own] = await Promise.all([
    shelvesOfEdition(id),
    ownRatingOf(id),
  ]);
  const reviews = await reviewsOf(slug, pageFrom(utisci), own);

  return (
    <>
      <EditionHeader edition={edition} known={known} own={own} />
      <Container className="flex flex-wrap gap-x-11 gap-y-10 py-12">
        <Reviews
          editionId={id}
          path={`/strip/${slug}`}
          own={own}
          reviews={reviews}
        />
        {otherEditions.length > 0 && <OtherEditions editions={otherEditions} />}
      </Container>
    </>
  );
}
