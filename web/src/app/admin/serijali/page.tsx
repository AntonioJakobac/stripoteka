import { getTranslations } from 'next-intl/server';
import { EmptyList } from '@/components/empty-list';
import { ListPage } from '@/components/admin/list-page';
import { RecordLink } from '@/components/admin/record-link';
import { RecordsTable } from '@/components/admin/records-table';
import { SERIES_RECORDS } from '@/lib/admin-records';
import { adminTitle } from '@/lib/admin-title';
import { requireEditor } from '@/lib/require-editor';
import { adminSeriesApi } from '@/services/http/admin';

export const generateMetadata = () => adminTitle(SERIES_RECORDS, 'list');

export default async function AdminSeriesPage() {
  const items = await adminSeriesApi.getList(
    await requireEditor(SERIES_RECORDS.path),
  );
  const t = await getTranslations('Records.series');
  const fields = await getTranslations('RecordFields');
  const common = await getTranslations('Common');

  return (
    <ListPage title={t('list')} newRecord={SERIES_RECORDS}>
      {items.length > 0 ? (
        <RecordsTable
          items={items}
          columns={[
            {
              name: fields('name'),
              className: 'w-[55%]',
              cell: ({ id, name }) => (
                <RecordLink path={`${SERIES_RECORDS.path}/${id}`} name={name} />
              ),
            },
            {
              name: common('publisher'),
              cell: ({ publisher }) => publisher.name,
            },
          ]}
        />
      ) : (
        <EmptyList title={t('empty')} text={t('emptyText')} />
      )}
    </ListPage>
  );
}
