import { NewEdition } from '@/components/admin/new-edition';
import { RecordPage } from '@/components/admin/record-page';
import { EDITION_RECORDS } from '@/lib/admin-records';
import { adminTitle } from '@/lib/admin-title';
import { getEditionChoices } from '@/lib/edition-choices';
import { requireEditor } from '@/lib/require-editor';

export const generateMetadata = () => adminTitle(EDITION_RECORDS, 'newOne');

export default async function NewEditionPage() {
  const cookie = await requireEditor(`${EDITION_RECORDS.path}/novi`);
  const choices = await getEditionChoices(cookie);

  return (
    <RecordPage kind={EDITION_RECORDS}>
      <NewEdition choices={choices} />
    </RecordPage>
  );
}
