import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { CatalogImport } from '@/components/admin/import/catalog-import';
import { Container } from '@/components/container';
import { EDITION_RECORDS } from '@/lib/admin-records';
import { requireEditor } from '@/lib/require-editor';

export async function generateMetadata() {
  const t = await getTranslations('Admin');
  return { title: t('pageTitle', { page: t('import') }) };
}

export default async function ImportPage() {
  await requireEditor('/admin/uvoz');
  const t = await getTranslations('Import');
  const admin = await getTranslations('Admin');
  const records = await getTranslations('Records.edition');

  return (
    <Container className="pt-9 pb-16">
      <p className="font-bold">
        <Link href={EDITION_RECORDS.listPath}>{records('list')}</Link> /{' '}
        {t('crumb')}
      </p>
      <h1 className="mt-0.5 text-[clamp(32px,4.2vw,52px)] leading-[1.08] font-extrabold">
        {admin('import')}
      </h1>
      <p className="mt-3 mb-6 max-w-[70ch]">{t('intro')}</p>
      <CatalogImport />
    </Container>
  );
}
