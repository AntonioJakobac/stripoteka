import type { Metadata } from 'next';
import { EmptyList } from '@/components/admin/empty-list';
import { ListPage } from '@/components/admin/list-page';
import { RecordLink } from '@/components/admin/record-link';
import { RecordsTable } from '@/components/admin/records-table';
import { SERIES_RECORDS } from '@/lib/admin-records';
import { requireEditor } from '@/lib/require-editor';
import { adminSeriesApi } from '@/services/http/admin';

export const metadata: Metadata = { title: 'Serijali, urednički panel' };

export default async function AdminSeriesPage() {
  const items = await adminSeriesApi.getList(
    await requireEditor(SERIES_RECORDS.path),
  );

  return (
    <ListPage title={SERIES_RECORDS.list} newRecord={SERIES_RECORDS}>
      {items.length > 0 ? (
        <RecordsTable
          items={items}
          columns={[
            {
              name: 'Naziv',
              className: 'w-[55%]',
              cell: ({ id, name }) => (
                <RecordLink path={`${SERIES_RECORDS.path}/${id}`} name={name} />
              ),
            },
            { name: 'Izdavač', cell: ({ publisher }) => publisher.name },
          ]}
        />
      ) : (
        <EmptyList
          title="Još nema nijednog serijala."
          text="Prvi unesi dugmetom „Novi serijal“."
        />
      )}
    </ListPage>
  );
}
