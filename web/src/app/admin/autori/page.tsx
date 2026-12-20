import type { Metadata } from 'next';
import { EmptyList } from '@/components/admin/empty-list';
import { ListPage } from '@/components/admin/list-page';
import { RecordLink } from '@/components/admin/record-link';
import { RecordsTable } from '@/components/admin/records-table';
import { AUTHOR_RECORDS } from '@/lib/admin-records';
import { requireEditor } from '@/lib/require-editor';
import { adminAuthorsApi } from '@/services/http/admin';

export const metadata: Metadata = { title: 'Autori, urednički panel' };

export default async function AdminAuthorsPage() {
  const items = await adminAuthorsApi.getList(
    await requireEditor(AUTHOR_RECORDS.path),
  );

  return (
    <ListPage title={AUTHOR_RECORDS.list} newRecord={AUTHOR_RECORDS}>
      {items.length > 0 ? (
        <RecordsTable
          items={items}
          columns={[
            {
              name: 'Ime',
              cell: ({ id, name }) => (
                <RecordLink path={`${AUTHOR_RECORDS.path}/${id}`} name={name} />
              ),
            },
          ]}
        />
      ) : (
        <EmptyList
          title="Još nema nijednog autora."
          text="Prvog unesi dugmetom „Novi autor“."
        />
      )}
    </ListPage>
  );
}
