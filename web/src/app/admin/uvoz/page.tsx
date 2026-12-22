import type { Metadata } from 'next';
import Link from 'next/link';
import { CatalogImport } from '@/components/admin/import/catalog-import';
import { Container } from '@/components/container';
import { EDITION_RECORDS } from '@/lib/admin-records';
import { requireEditor } from '@/lib/require-editor';

export const metadata: Metadata = { title: 'Masovni uvoz, urednički panel' };

export default async function ImportPage() {
  await requireEditor('/admin/uvoz');

  return (
    <Container className="pt-9 pb-16">
      <p className="font-bold">
        <Link href={EDITION_RECORDS.listPath}>{EDITION_RECORDS.list}</Link> /
        masovni uvoz
      </p>
      <h1 className="mt-0.5 text-[clamp(32px,4.2vw,52px)] leading-[1.08] font-extrabold">
        Masovni uvoz
      </h1>
      <p className="mt-3 mb-6 max-w-[70ch]">
        Iz jednog CSV ili JSON fajla unesi ili izmeni mnogo stripova odjednom.
        Pre upisa vidiš šta će se desiti.
      </p>
      <CatalogImport />
    </Container>
  );
}
