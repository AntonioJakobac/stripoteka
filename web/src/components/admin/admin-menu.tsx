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
    <div className="border-b border-line bg-sand py-3">
      <Container className="flex flex-wrap items-center justify-between gap-x-7 gap-y-2">
        <span className="text-xl font-extrabold">Urednički panel</span>
        <nav aria-label="Urednički meni" className="flex flex-wrap gap-1">
          {LINKS.map(({ href, name }) => (
            <Link
              key={href}
              href={href}
              aria-current={href === current.href ? 'page' : undefined}
              className="rounded-control px-3.5 leading-11 font-extrabold no-underline outline-petrol hover:text-petrol focus-visible:outline-3 aria-[current]:bg-petrol aria-[current]:text-white"
            >
              {name}
            </Link>
          ))}
        </nav>
      </Container>
    </div>
  );
}
