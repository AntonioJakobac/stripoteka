import Link from 'next/link';
import { Container } from './container';

export function SiteHeader() {
  return (
    <header className="border-b-3 border-ink bg-lamp py-3">
      <Container className="flex flex-wrap items-center justify-between gap-x-7 gap-y-2">
        <Link
          href="/"
          className="font-title text-[25px] leading-12 no-underline"
        >
          Stripoteka
        </Link>
        <nav aria-label="Glavni meni">
          <Link
            href="/"
            className="inline-block rounded-full px-4 leading-11 font-bold no-underline"
          >
            Serijali
          </Link>
        </nav>
      </Container>
    </header>
  );
}
