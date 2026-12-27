import type { Metadata } from 'next';
import { RecordPage } from '@/components/admin/record-page';
import { PublisherForm } from '@/components/admin/publisher-form';
import { PUBLISHER_RECORDS } from '@/lib/admin-records';
import { adminTitle } from '@/lib/admin-title';
import { recordForEditor } from '@/lib/require-editor';
import { adminPublishersApi } from '@/services/http/admin';

const getPublisher = recordForEditor(PUBLISHER_RECORDS, (cookie, id) =>
  adminPublishersApi.getById(cookie, id),
);

export async function generateMetadata({
  params,
}: PageProps<'/admin/izdavaci/[id]'>): Promise<Metadata> {
  // Asked for here too, so a record that does not exist gets the title of the 404 page.
  await getPublisher((await params).id);
  return adminTitle(PUBLISHER_RECORDS, 'edit');
}

export default async function EditPublisherPage({
  params,
}: PageProps<'/admin/izdavaci/[id]'>) {
  const publisher = await getPublisher((await params).id);

  return (
    <RecordPage kind={PUBLISHER_RECORDS} name={publisher.name}>
      <PublisherForm publisher={publisher} />
    </RecordPage>
  );
}
