import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { headerButtonClass } from '@/components/button-class';
import { Container } from '@/components/container';
import { profilePath } from '@/lib/profile-path';
import { signInPath } from '@/lib/sign-in-path';
import type { Visitor } from '@/lib/visitor';
import type { Profile } from '@/services/http/profiles';
import { Armchair } from './armchair';
import { HomeShelf } from './home-shelf';

type Props = {
  visitor: Visitor;
  /** Missing for guests, and when the API did not send it. */
  own?: Profile;
};

export function Hero({ visitor, own }: Props) {
  const t = useTranslations('Home');
  const header = useTranslations('Header');
  const profile = useTranslations('Profile');
  const isEmpty = own?.counts.owned === 0;

  return (
    <section className="border-b border-line bg-petrol bg-[linear-gradient(to_top,var(--color-walnut)_0_60px,var(--color-ink)_60px_64px,transparent_64px)] text-white">
      <Container className="flex items-end gap-10 pt-10 pb-7">
        <div className="min-w-0 flex-1 self-center">
          <h1 className="font-extrabold text-[clamp(33px,4.4vw,54px)] leading-[1.08] text-balance">
            {t('title')}
          </h1>
          {visitor === 'guest' && (
            <>
              <p className="mt-3 mb-6 text-lg font-bold">{t('intro')}</p>
              {/* Not a Link: someone who signed in in another tab has to get a new header too. */}
              <a
                href={signInPath('/', 'registracija')}
                className={headerButtonClass}
              >
                {t('start')}
              </a>
            </>
          )}
          {own && (
            <div className="mt-3 flex flex-wrap items-center gap-x-6 gap-y-3 text-lg font-bold">
              <p>
                {isEmpty ? (
                  <>
                    {profile('ownEmptyTitle')}{' '}
                    {profile.rich('ownEmptyText', {
                      link: (text) => (
                        <Link href="/pretraga" className="hover:text-white">
                          {text}
                        </Link>
                      ),
                    })}
                  </>
                ) : (
                  <>
                    {t('owned', { count: own.counts.owned })}
                    {own.unread > 0 && (
                      <> {profile('unread', { count: own.unread })}</>
                    )}
                  </>
                )}
              </p>
              <Link
                href={profilePath(own.slug)}
                prefetch={false}
                className={headerButtonClass}
              >
                {header('myShelves')}
              </Link>
            </div>
          )}
          {own && !isEmpty ? (
            <HomeShelf series={own.series} />
          ) : (
            // Keeps the text above the floor.
            <div aria-hidden="true" className="h-20" />
          )}
        </div>
        <Armchair />
      </Container>
    </section>
  );
}
