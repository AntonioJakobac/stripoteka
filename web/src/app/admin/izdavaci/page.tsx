import { getTranslations } from 'next-intl/server';
import { EmptyList } from '@/components/empty-list';
import { ListPage } from '@/components/admin/list-page';
import { RecordLink } from '@/components/admin/record-link';
import { RecordsTable } from '@/components/admin/records-table';
import { PUBLISHER_RECORDS } from '@/lib/admin-records';
import { adminTitle } from '@/lib/admin-title';
import { requireEditor } from '@/lib/require-editor';
import { adminPublishersApi } from '@/services/http/admin';

export const generateMetadata = () => adminTitle(PUBLISHER_RECORDS, 'list');

export default async function AdminPublishersPage() {
  const items = await adminPublishersApi.getList(
    await requireEditor(PUBLISHER_RECORDS.path),
  );
  const t = await getTranslations('Records.publisher');
  const fields = await getTranslations('RecordFields');

  return (
    <ListPage title={t('list')} newRecord={PUBLISHER_RECORDS}>
      {items.length > 0 ? (
        <RecordsTable
          items={items}
          columns={[
            {
              name: fields('name'),
              cell: ({ id, name }) => (
                <RecordLink
                  path={`${PUBLISHER_RECORDS.path}/${id}`}
                  name={name}
                />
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
