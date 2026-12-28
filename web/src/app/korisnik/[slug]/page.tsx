import type { Metadata } from 'next';
import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { Container } from '@/components/container';
import { EmptyList } from '@/components/empty-list';
import { Pager } from '@/components/pager';
import { ClosestSeries } from '@/components/profile/closest-series';
import { LastRatings } from '@/components/profile/last-ratings';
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

const getProfile = pageData((slug: string, shelf: Shelf, page?: string) =>
  orNotFound(profilesApi.getShelf(slug, shelf, page)),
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
    profile: await getProfile((await params).slug, shelf, pageFrom(strana)),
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
  const t = await getTranslations('Profile');
  return {
    title: t('title', { name: shelfName }),
    description: t('description', { name: shelfName }),
    robots: { index: false },
  };
}

export default async function ProfilePage(
  props: PageProps<'/korisnik/[slug]'>,
) {
  const { shelf, profile } = await profileFrom(props);
  const { asOf, slug, unread, series, editions, page, lastPage } = profile;
  const { lastRatings, closest } = profile;
  const viewer = await viewerOf(slug);
  const t = await getTranslations('Profile');

  return (
    <>
      {viewer === 'owner' && <RefreshAfterChange asOf={asOf} />}
      <section className="border-b border-line bg-sand">
        <Container className="pb-12">
          <ProfileHeader profile={profile} shelf={shelf} viewer={viewer} />
          {shelf === 'read' && unread > 0 && (
            <p className="mb-2 text-lg font-extrabold">
              {t('unread', { count: unread })}
            </p>
          )}
          {series.length > 0 && (
            <>
              <SeriesShelves
                series={series}
                gapLabel={t(shelf === 'read' ? 'gapRead' : 'gapOwned')}
              />
              <p className="mt-6.5 font-bold">
                {t(shelf === 'read' ? 'gapsRead' : 'gapsOwned')}
              </p>
            </>
          )}
          {editions.length > 0 && <WantedComics editions={editions} />}
          {series.length + editions.length === 0 &&
            (viewer === 'owner' ? (
              <EmptyList
                title={t('ownEmptyTitle')}
                text={t.rich('ownEmptyText', {
                  link: (text) => (
                    <Link href="/pretraga" className="font-extrabold">
                      {text}
                    </Link>
                  ),
                })}
              />
            ) : (
              <EmptyList title={t('empty')} />
            ))}
          <Pager
            page={page}
            lastPage={lastPage}
            pathOf={(target) => profilePath(slug, shelf, target)}
          />
        </Container>
      </section>
      {lastRatings.length + closest.length > 0 && (
        <Container className="flex flex-wrap gap-x-14 gap-y-9 pt-10 pb-12">
          {lastRatings.length > 0 && <LastRatings lastRatings={lastRatings} />}
          {closest.length > 0 && <ClosestSeries closest={closest} />}
        </Container>
      )}
    </>
  );
}
