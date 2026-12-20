import type { Metadata } from 'next';
import { EmptyList } from '@/components/admin/empty-list';
import { ListPage } from '@/components/admin/list-page';
import { RecordsTable } from '@/components/admin/records-table';
import { requireEditor } from '@/lib/require-editor';
import { adminPublishersApi } from '@/services/http/admin';

export const metadata: Metadata = { title: 'Izdavači, urednički panel' };

export default async function AdminPublishersPage() {
  const items = await adminPublishersApi.getList(
    await requireEditor('/admin/izdavaci'),
  );

  return (
    <ListPage title="Izdavači">
      {items.length > 0 ? (
        <RecordsTable
          items={items}
          columns={[
            {
              name: 'Naziv',
              cell: ({ name }) => (
                <span className="font-extrabold">{name}</span>
              ),
            },
          ]}
        />
      ) : (
        <EmptyList title="Još nema nijednog izdavača." />
      )}
    </ListPage>
  );
}
