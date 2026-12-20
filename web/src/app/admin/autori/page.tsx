import type { Metadata } from 'next';
import { EmptyList } from '@/components/admin/empty-list';
import { ListPage } from '@/components/admin/list-page';
import { RecordsTable } from '@/components/admin/records-table';
import { requireEditor } from '@/lib/require-editor';
import { adminAuthorsApi } from '@/services/http/admin';

export const metadata: Metadata = { title: 'Autori, urednički panel' };

export default async function AdminAuthorsPage() {
  const items = await adminAuthorsApi.getList(
    await requireEditor('/admin/autori'),
  );

  return (
    <ListPage title="Autori">
      {items.length > 0 ? (
        <RecordsTable
          items={items}
          columns={[
            {
              name: 'Ime',
              cell: ({ name }) => (
                <span className="font-extrabold">{name}</span>
              ),
            },
          ]}
        />
      ) : (
        <EmptyList title="Još nema nijednog autora." />
      )}
    </ListPage>
  );
}
