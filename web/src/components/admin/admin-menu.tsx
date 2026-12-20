'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Container } from '@/components/container';

const LINKS = [
  { href: '/admin', name: 'Stripovi' },
  { href: '/admin/serijali', name: 'Serijali' },
  { href: '/admin/izdavaci', name: 'Izdavači' },
  { href: '/admin/autori', name: 'Autori' },
];

export function AdminMenu() {
  const pathname = usePathname();
  const current =
    LINKS.slice(1).find(({ href }) => pathname.startsWith(href)) ?? LINKS[0];

  return (
    <div className="bg-ink py-3 text-paper">
      <Container className="flex flex-wrap items-center justify-between gap-x-7 gap-y-2">
        <span className="font-title text-xl text-lamp">Urednički panel</span>
        <nav aria-label="Urednički meni" className="flex flex-wrap gap-1">
          {LINKS.map(({ href, name }) => (
            <Link
              key={href}
              href={href}
              aria-current={href === current.href ? 'page' : undefined}
              className="rounded-full px-3.5 leading-11 font-extrabold no-underline outline-lamp hover:text-lamp focus-visible:outline-3 aria-[current]:bg-lamp aria-[current]:text-ink"
            >
              {name}
            </Link>
          ))}
        </nav>
      </Container>
    </div>
  );
}
