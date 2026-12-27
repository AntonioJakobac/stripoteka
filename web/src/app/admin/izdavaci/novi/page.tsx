import { RecordPage } from '@/components/admin/record-page';
import { PublisherForm } from '@/components/admin/publisher-form';
import { PUBLISHER_RECORDS } from '@/lib/admin-records';
import { adminTitle } from '@/lib/admin-title';
import { requireEditor } from '@/lib/require-editor';

export const generateMetadata = () => adminTitle(PUBLISHER_RECORDS, 'newOne');

export default async function NewPublisherPage() {
  await requireEditor(`${PUBLISHER_RECORDS.path}/novi`);

  return (
    <RecordPage kind={PUBLISHER_RECORDS}>
      <PublisherForm />
    </RecordPage>
  );
}
