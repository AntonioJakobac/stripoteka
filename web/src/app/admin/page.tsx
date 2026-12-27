import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { ArrowIcon } from '@/components/arrow-icon';
import { whiteButtonClass } from '@/components/button-class';
import { EditionsSearch } from '@/components/admin/editions-search';
import { EditionsTable } from '@/components/admin/editions-table';
import { EmptyList } from '@/components/empty-list';
import { ListPage } from '@/components/admin/list-page';
import { Pager } from '@/components/pager';
import { EDITION_RECORDS } from '@/lib/admin-records';
import { adminTitle } from '@/lib/admin-title';
import { requireEditor } from '@/lib/require-editor';
import { listPath, pageFrom, searchFrom } from '@/lib/search-query';
import { adminEditionsApi } from '@/services/http/admin';

export const generateMetadata = () => adminTitle(EDITION_RECORDS, 'list');

export default async function AdminEditionsPage({
  searchParams,
}: PageProps<'/admin'>) {
  const { q, strana } = await searchParams;
  const search = searchFrom(q);
  const wantedPage = pageFrom(strana);
  const cookie = await requireEditor(listPath('/admin', search, wantedPage));
  const { items, total, page, lastPage } = await adminEditionsApi.getList(
    cookie,
    { q: search, page: wantedPage },
  );
  const t = await getTranslations('Admin');
  const records = await getTranslations('Records.edition');

  return (
    <ListPage
      title={records('list')}
      newRecord={EDITION_RECORDS}
      otherButton={
        <Link href="/admin/uvoz" className={whiteButtonClass}>
          <ArrowIcon direction="up" />
          {t('import')}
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
          title={t('nothingTitle', { search })}
          text={t('nothingText')}
        />
      ) : (
        <EmptyList title={records('empty')} text={records('emptyText')} />
      )}
      <Pager
        page={page}
        lastPage={lastPage}
        pathOf={(target) => listPath('/admin', search, String(target))}
      />
    </ListPage>
  );
}
