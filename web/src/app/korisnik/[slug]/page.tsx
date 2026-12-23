import type { Metadata } from 'next';
import Link from 'next/link';
import { Container } from '@/components/container';
import { EmptyList } from '@/components/empty-list';
import { Pager } from '@/components/pager';
import { ClosestSeries } from '@/components/profile/closest-series';
import {
  ProfileHeader,
  type Viewer,
} from '@/components/profile/profile-header';
import { RefreshAfterChange } from '@/components/profile/refresh-after-change';
import { SeriesShelves } from '@/components/profile/series-shelves';
import { WantedComics } from '@/components/profile/wanted-comics';
import { orNotFound, pageData } from '@/lib/page-data';
import { profilePath, shelfFrom } from '@/lib/profile-path';
import { pageFrom } from '@/lib/search-query';
import { getVisitor } from '@/lib/visitor';
import { profilesApi } from '@/services/http/profiles';
import type { Shelf } from '@/services/http/shelves';

const getProfile = pageData(
  async (slug: string, shelf: Shelf, page?: string) => {
    const at = Date.now();
    return {
      at,
      profile: await orNotFound(profilesApi.getShelf(slug, shelf, page)),
    };
  },
);

/** The page and its metadata have to ask with the same arguments to share one request. */
async function profileFrom({
  params,
  searchParams,
}: PageProps<'/korisnik/[slug]'>) {
  const { polica, strana } = await searchParams;
  const shelf = shelfFrom(polica);
  return {
    shelf,
    ...(await getProfile((await params).slug, shelf, pageFrom(strana))),
  };
}

async function viewerOf(slug: string): Promise<Viewer> {
  const visitor = await getVisitor();
  if (visitor === 'unknown') {
    return 'unknown';
  }
  return visitor !== 'guest' && visitor.slug === slug ? 'owner' : 'other';
}

export async function generateMetadata(
  props: PageProps<'/korisnik/[slug]'>,
): Promise<Metadata> {
  const { shelfName } = (await profileFrom(props)).profile;
  return {
    title: `Police: ${shelfName}`,
    description: `Stripovi koje ${shelfName} ima, čita i želi.`,
    robots: { index: false },
  };
}

export default async function ProfilePage(
  props: PageProps<'/korisnik/[slug]'>,
) {
  const { at, shelf, profile } = await profileFrom(props);
  const { slug, unread, series, editions, page, lastPage, closest } = profile;
  const viewer = await viewerOf(slug);

  return (
    <>
      {viewer === 'owner' && <RefreshAfterChange at={at} />}
      <section className="border-b border-line bg-sand">
        <Container className="pb-12">
          <ProfileHeader profile={profile} shelf={shelf} viewer={viewer} />
          {shelf === 'read' && unread > 0 && (
            <p className="mb-2 text-lg font-extrabold">
              Na čitanje čeka još {unread}.
            </p>
          )}
          {series.length > 0 && (
            <>
              <SeriesShelves
                series={series}
                gapLabel={shelf === 'read' ? 'čeka na čitanje' : 'prazno mesto'}
              />
              <p className="mt-6.5 font-bold">
                {shelf === 'read'
                  ? 'Isprekidan hrbat je strip koji čeka na čitanje.'
                  : 'Isprekidan hrbat je rupa na polici: broj koji fali.'}
              </p>
            </>
          )}
          {editions.length > 0 && <WantedComics editions={editions} />}
          {series.length + editions.length === 0 &&
            (viewer === 'owner' ? (
              <EmptyList
                title="Ovde još nema stripova."
                text={
                  <>
                    <Link href="/pretraga" className="font-extrabold">
                      Nađi strip
                    </Link>{' '}
                    i udari pečat.
                  </>
                }
              />
            ) : (
              <EmptyList title="Na ovoj polici još nema stripova." />
            ))}
          <Pager
            page={page}
            lastPage={lastPage}
            pathOf={(target) => profilePath(slug, shelf, target)}
          />
        </Container>
      </section>
      {closest.length > 0 && <ClosestSeries closest={closest} />}
    </>
  );
}
