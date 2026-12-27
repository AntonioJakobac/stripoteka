import type { Metadata } from 'next';
import { EditEdition } from '@/components/admin/edit-edition';
import { RecordPage } from '@/components/admin/record-page';
import { EDITION_RECORDS } from '@/lib/admin-records';
import { adminTitle } from '@/lib/admin-title';
import { getEditionChoices } from '@/lib/edition-choices';
import { recordForEditor } from '@/lib/require-editor';
import { adminEditionsApi } from '@/services/http/admin';

const getEdition = recordForEditor(EDITION_RECORDS, async (cookie, id) => {
  const [edition, choices] = await Promise.all([
    adminEditionsApi.getById(cookie, id),
    getEditionChoices(cookie),
  ]);
  return { edition, choices };
});

export async function generateMetadata({
  params,
}: PageProps<'/admin/stripovi/[id]'>): Promise<Metadata> {
  // Asked for here too, so a record that does not exist gets the title of the 404 page.
  await getEdition((await params).id);
  return adminTitle(EDITION_RECORDS, 'edit');
}

export default async function EditEditionPage({
  params,
}: PageProps<'/admin/stripovi/[id]'>) {
  const { edition, choices } = await getEdition((await params).id);

  return (
    <RecordPage kind={EDITION_RECORDS} name={edition.title}>
      <EditEdition edition={edition} choices={choices} />
    </RecordPage>
  );
}
