import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { EditionHeader } from '@/components/edition/edition-header';
import { OtherEditions } from '@/components/edition/other-editions';
import { shelvesOfEdition } from '@/lib/known-shelves';
import { pageDataBySlug } from '@/lib/page-data';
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
}: PageProps<'/strip/[slug]'>) {
  const edition = await getEdition((await params).slug);
  const known = await shelvesOfEdition(edition.id);

  return (
    <>
      <EditionHeader edition={edition} known={known} />
      {edition.otherEditions.length > 0 && (
        <OtherEditions editions={edition.otherEditions} />
      )}
    </>
  );
}
