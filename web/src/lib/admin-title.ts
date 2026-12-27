import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import type { RecordKind } from './admin-records';

/** What the browser tab says on a page of the admin part. */
export async function adminTitle(
  { id }: RecordKind,
  page: 'list' | 'newOne' | 'edit',
): Promise<Metadata> {
  const t = await getTranslations('Admin');
  const records = await getTranslations('Records');
  return { title: t('pageTitle', { page: records(`${id}.${page}`) }) };
}
