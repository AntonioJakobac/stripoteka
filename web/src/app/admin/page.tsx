import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowIcon } from '@/components/arrow-icon';
import { whiteButtonClass } from '@/components/button-class';
import { EditionsSearch } from '@/components/admin/editions-search';
import { EditionsTable } from '@/components/admin/editions-table';
import { EmptyList } from '@/components/admin/empty-list';
import { ListPage } from '@/components/admin/list-page';
import { Pager } from '@/components/admin/pager';
import { EDITION_RECORDS } from '@/lib/admin-records';
import { requireEditor } from '@/lib/require-editor';
import { adminEditionsApi } from '@/services/http/admin';

export const metadata: Metadata = { title: 'Stripovi, urednički panel' };

type Param = string | string[] | undefined;

/** Tidied like on the server, so the page shows what was really searched. */
const searchFrom = (q: Param) =>
  typeof q === 'string' ? q.replace(/[\s\p{Cc}]+/gu, ' ').trim() : '';

function listPath(search: string, page?: string) {
  const query = new URLSearchParams({
    ...(search && { q: search }),
    ...(page && page !== '1' && { strana: page }),
  }).toString();
  return query ? `/admin?${query}` : '/admin';
}

export default async function AdminEditionsPage({
  searchParams,
}: PageProps<'/admin'>) {
  const { q, strana } = await searchParams;
  const search = searchFrom(q);
  const wantedPage = typeof strana === 'string' ? strana : undefined;
  const cookie = await requireEditor(listPath(search, wantedPage));
  const { items, total, page, lastPage } = await adminEditionsApi.getList(
    cookie,
    { q: search, page: wantedPage },
  );

  return (
    <ListPage
      title={EDITION_RECORDS.list}
      newRecord={EDITION_RECORDS}
      otherButton={
        <Link href="/admin/uvoz" className={whiteButtonClass}>
          <ArrowIcon direction="up" />
          Masovni uvoz
        </Link>
      }
    >
      {(search || total > 0) && (
        <EditionsSearch search={search} total={total} />
      )}
      {total > 0 ? (
        <EditionsTable editions={items} />
      ) : search ? (
        <EmptyList
          title={`Nema stripa za „${search}“.`}
          text="Probaj drugi naslov ili serijal. Kvačice se razlikuju: č nije isto što i c."
        />
      ) : (
        <EmptyList
          title="Još nema nijednog stripa."
          text="Prvi unesi dugmetom „Novi strip“."
        />
      )}
      <Pager
        page={page}
        lastPage={lastPage}
        pathOf={(target) => listPath(search, String(target))}
      />
    </ListPage>
  );
}
