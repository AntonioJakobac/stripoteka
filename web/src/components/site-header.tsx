import Link from 'next/link';
import { getVisitor } from '@/lib/visitor';
import { SignInLink } from './account/sign-in-link';
import { SignOutButton } from './account/sign-out-button';
import { Container } from './container';

export async function SiteHeader() {
  const visitor = await getVisitor();

  return (
    <header className="border-b-3 border-ink bg-lamp py-3">
      <Container className="flex flex-wrap items-center justify-between gap-x-7 gap-y-2">
        <Link
          href="/"
          className="font-title text-[25px] leading-12 no-underline"
        >
          Stripoteka
        </Link>
        <div className="flex max-w-full min-w-0 flex-wrap items-center justify-end gap-x-3.5 gap-y-2">
          <nav aria-label="Glavni meni">
            <Link
              href="/"
              className="inline-block rounded-full px-4 leading-11 font-bold no-underline"
            >
              Serijali
            </Link>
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
