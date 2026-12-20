import type { Metadata } from 'next';
import { RecordPage } from '@/components/admin/record-page';
import { PublisherForm } from '@/components/admin/publisher-form';
import { PUBLISHER_RECORDS } from '@/lib/admin-records';
import { requireEditor } from '@/lib/require-editor';

export const metadata: Metadata = { title: 'Novi izdavač, urednički panel' };

export default async function NewPublisherPage() {
  await requireEditor(`${PUBLISHER_RECORDS.path}/novi`);

  return (
    <RecordPage kind={PUBLISHER_RECORDS}>
      <PublisherForm />
    </RecordPage>
  );
}
