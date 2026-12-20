import type { Metadata } from 'next';
import { EmptyList } from '@/components/admin/empty-list';
import { ListPage } from '@/components/admin/list-page';
import { RecordsTable } from '@/components/admin/records-table';
import { requireEditor } from '@/lib/require-editor';
import { adminSeriesApi } from '@/services/http/admin';

export const metadata: Metadata = { title: 'Serijali, urednički panel' };

export default async function AdminSeriesPage() {
  const items = await adminSeriesApi.getList(
    await requireEditor('/admin/serijali'),
  );

  return (
    <ListPage title="Serijali">
      {items.length > 0 ? (
        <RecordsTable
          items={items}
          columns={[
            {
              name: 'Naziv',
              className: 'w-[55%]',
              cell: ({ name }) => (
                <span className="font-extrabold">{name}</span>
              ),
            },
            { name: 'Izdavač', cell: ({ publisher }) => publisher.name },
          ]}
        />
      ) : (
        <EmptyList title="Još nema nijednog serijala." />
      )}
    </ListPage>
  );
}
