import type { Metadata } from 'next';
import { EditionHeader } from '@/components/edition/edition-header';
import { OtherEditions } from '@/components/edition/other-editions';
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
  return {
    title: `${title}, ${issue}`,
    description:
      description ?? `${title}, ${issue}. Izdavač: ${publisher.name}.`,
  };
}

export default async function EditionPage({
  params,
}: PageProps<'/strip/[slug]'>) {
  const edition = await getEdition((await params).slug);

  return (
    <>
      <EditionHeader edition={edition} />
      {edition.otherEditions.length > 0 && (
        <OtherEditions editions={edition.otherEditions} />
      )}
    </>
  );
}
