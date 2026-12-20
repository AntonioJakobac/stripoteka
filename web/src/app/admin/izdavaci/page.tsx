import type { Metadata } from 'next';
import { EmptyList } from '@/components/admin/empty-list';
import { ListPage } from '@/components/admin/list-page';
import { RecordLink } from '@/components/admin/record-link';
import { RecordsTable } from '@/components/admin/records-table';
import { PUBLISHER_RECORDS } from '@/lib/admin-records';
import { requireEditor } from '@/lib/require-editor';
import { adminPublishersApi } from '@/services/http/admin';

export const metadata: Metadata = { title: 'Izdavači, urednički panel' };

export default async function AdminPublishersPage() {
  const items = await adminPublishersApi.getList(
    await requireEditor(PUBLISHER_RECORDS.path),
  );

  return (
    <ListPage title={PUBLISHER_RECORDS.list} newRecord={PUBLISHER_RECORDS}>
      {items.length > 0 ? (
        <RecordsTable
          items={items}
          columns={[
            {
              name: 'Naziv',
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
        <EmptyList
          title="Još nema nijednog izdavača."
          text="Prvog unesi dugmetom „Novi izdavač“."
        />
      )}
    </ListPage>
  );
}
