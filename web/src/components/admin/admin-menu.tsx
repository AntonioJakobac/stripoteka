'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { Container } from '@/components/container';
import {
  AUTHOR_RECORDS,
  EDITION_RECORDS,
  PUBLISHER_RECORDS,
  SERIES_RECORDS,
} from '@/lib/admin-records';

const LINKS = [
  EDITION_RECORDS,
  SERIES_RECORDS,
  PUBLISHER_RECORDS,
  AUTHOR_RECORDS,
];

export function AdminMenu() {
  const t = useTranslations('Admin');
  const header = useTranslations('Header');
  const records = useTranslations('Records');
  const pathname = usePathname();
  const current =
    LINKS.slice(1).find(({ listPath }) => pathname.startsWith(listPath)) ??
    LINKS[0];

  return (
    <div className="border-b border-line bg-sand py-3">
      <Container className="flex flex-wrap items-center justify-between gap-x-7 gap-y-2">
        <span className="text-xl font-extrabold">{header('admin')}</span>
        <nav aria-label={t('menu')} className="flex flex-wrap gap-1">
          {LINKS.map(({ id, listPath }) => (
            <Link
              key={id}
              href={listPath}
              aria-current={id === current.id ? 'page' : undefined}
              className="rounded-control px-3.5 leading-11 font-extrabold no-underline outline-petrol hover:text-petrol focus-visible:outline-3 aria-[current]:bg-petrol aria-[current]:text-white"
            >
              {records(`${id}.list`)}
            </Link>
          ))}
        </nav>
      </Container>
    </div>
  );
}
