import type { Metadata } from 'next';
import { RecordPage } from '@/components/admin/record-page';
import { AuthorForm } from '@/components/admin/author-form';
import { AUTHOR_RECORDS } from '@/lib/admin-records';
import { adminTitle } from '@/lib/admin-title';
import { recordForEditor } from '@/lib/require-editor';
import { adminAuthorsApi } from '@/services/http/admin';

const getAuthor = recordForEditor(AUTHOR_RECORDS, (cookie, id) =>
  adminAuthorsApi.getById(cookie, id),
);

export async function generateMetadata({
  params,
}: PageProps<'/admin/autori/[id]'>): Promise<Metadata> {
  // Asked for here too, so a record that does not exist gets the title of the 404 page.
  await getAuthor((await params).id);
  return adminTitle(AUTHOR_RECORDS, 'edit');
}

export default async function EditAuthorPage({
  params,
}: PageProps<'/admin/autori/[id]'>) {
  const author = await getAuthor((await params).id);

  return (
    <RecordPage kind={AUTHOR_RECORDS} name={author.name}>
      <AuthorForm author={author} />
    </RecordPage>
  );
}
