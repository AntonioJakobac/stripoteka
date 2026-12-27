import { getTranslations } from 'next-intl/server';
import { EmptyList } from '@/components/empty-list';
import { ListPage } from '@/components/admin/list-page';
import { RecordLink } from '@/components/admin/record-link';
import { RecordsTable } from '@/components/admin/records-table';
import { AUTHOR_RECORDS } from '@/lib/admin-records';
import { adminTitle } from '@/lib/admin-title';
import { requireEditor } from '@/lib/require-editor';
import { adminAuthorsApi } from '@/services/http/admin';

export const generateMetadata = () => adminTitle(AUTHOR_RECORDS, 'list');

export default async function AdminAuthorsPage() {
  const items = await adminAuthorsApi.getList(
    await requireEditor(AUTHOR_RECORDS.path),
  );
  const t = await getTranslations('Records.author');
  const fields = await getTranslations('RecordFields');

  return (
    <ListPage title={t('list')} newRecord={AUTHOR_RECORDS}>
      {items.length > 0 ? (
        <RecordsTable
          items={items}
          columns={[
            {
              name: fields('authorName'),
              cell: ({ id, name }) => (
                <RecordLink path={`${AUTHOR_RECORDS.path}/${id}`} name={name} />
              ),
            },
          ]}
        />
      ) : (
        <EmptyList title={t('empty')} text={t('emptyText')} />
      )}
    </ListPage>
  );
}
