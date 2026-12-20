import type { Metadata } from 'next';
import { NewEdition } from '@/components/admin/new-edition';
import { RecordPage } from '@/components/admin/record-page';
import { EDITION_RECORDS } from '@/lib/admin-records';
import { getEditionChoices } from '@/lib/edition-choices';
import { requireEditor } from '@/lib/require-editor';

export const metadata: Metadata = { title: 'Novi strip, urednički panel' };

export default async function NewEditionPage() {
  const cookie = await requireEditor(`${EDITION_RECORDS.path}/novi`);
  const choices = await getEditionChoices(cookie);

  return (
    <RecordPage kind={EDITION_RECORDS}>
      <NewEdition choices={choices} />
    </RecordPage>
  );
}
