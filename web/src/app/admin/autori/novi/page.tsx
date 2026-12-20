import type { Metadata } from 'next';
import { RecordPage } from '@/components/admin/record-page';
import { AuthorForm } from '@/components/admin/author-form';
import { AUTHOR_RECORDS } from '@/lib/admin-records';
import { requireEditor } from '@/lib/require-editor';

export const metadata: Metadata = { title: 'Novi autor, urednički panel' };

export default async function NewAuthorPage() {
  await requireEditor(`${AUTHOR_RECORDS.path}/novi`);

  return (
    <RecordPage kind={AUTHOR_RECORDS}>
      <AuthorForm />
    </RecordPage>
  );
}
