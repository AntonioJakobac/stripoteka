import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { profilePath } from '@/lib/profile-path';
import { getVisitor } from '@/lib/visitor';
import { SignInLink } from './account/sign-in-link';
import { SignOutButton } from './account/sign-out-button';
import { Container } from './container';
import { HeaderSearch } from './header-search';

const menuLinkClass =
  'rounded-control px-4 leading-11 font-bold no-underline hover:bg-white/15';

export async function SiteHeader({ withSearch = true }) {
  const visitor = await getVisitor();
  const t = await getTranslations('Header');
  const common = await getTranslations('Common');

  return (
    <header className="bg-petrol-dark py-3 text-white">
      <Container className="flex flex-wrap items-center justify-between gap-x-7 gap-y-2">
        <Link
          href="/"
          className="font-logo text-[25px] leading-12 no-underline"
        >
          Stripoteka
        </Link>
        {withSearch && <HeaderSearch />}
        <div className="flex max-w-full min-w-0 flex-wrap items-center justify-end gap-x-3.5 gap-y-2">
          <nav aria-label={t('menu')} className="flex flex-wrap">
            <Link href="/#serijali" className={menuLinkClass}>
              {common('series')}
            </Link>
            {/* Otherwise every page would ask the API for the whole profile. */}
            {typeof visitor === 'object' && (
              <Link
                href={profilePath(visitor.slug)}
                prefetch={false}
                className={menuLinkClass}
              >
                {t('myShelves')}
              </Link>
            )}
            {typeof visitor === 'object' && visitor.isEditor && (
              <Link href="/admin" className={menuLinkClass}>
                {t('admin')}
              </Link>
            )}
          </nav>
          {visitor === 'guest' && <SignInLink />}
          {typeof visitor === 'object' && (
            <>
              <span className="max-w-60 min-w-16 flex-1 truncate font-extrabold">
                {visitor.shelfName}
              </span>
              <SignOutButton />
            </>
          )}
        </div>
      </Container>
    </header>
  );
}
