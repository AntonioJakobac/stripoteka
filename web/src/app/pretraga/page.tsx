import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { Container } from '@/components/container';
import { EmptyList } from '@/components/empty-list';
import { Pager } from '@/components/pager';
import { FoundEditions } from '@/components/search/found-editions';
import { SearchOrder } from '@/components/search/search-order';
import { SearchHeader } from '@/components/search/search-header';
import { pageData } from '@/lib/page-data';
import {
  listPath,
  MAX_SEARCH_LENGTH,
  pageFrom,
  searchFrom,
} from '@/lib/search-query';
import { sortFrom } from '@/lib/search-sort';
import {
  searchApi,
  type SearchPage as Result,
  type SearchSort,
} from '@/services/http/search';

const find = pageData((search: string, page?: string, sort?: SearchSort) =>
  searchApi.find(search, page, sort),
);

/** By letters, because slice() on the text could cut one in half. */
const shortened = (search: string) =>
  Array.from(search).slice(0, MAX_SEARCH_LENGTH).join('').trimEnd();

/** Without a letter or a digit there is nothing to look for, so the server returns the whole catalog. */
const hasWords = (search: string) =>
  /[\p{L}\p{N}]/u.test(search.normalize('NFKD'));

async function resultTitle(search: string, { total, isGuess }: Result) {
  const t = await getTranslations('Search');
  const common = await getTranslations('Common');
  if (!hasWords(search)) {
    return t('all', { count: total });
  }
  return isGuess
    ? t('guess', { search })
    : common('comicsFound', { count: total, search });
}

export async function generateMetadata({
  searchParams,
}: PageProps<'/pretraga'>): Promise<Metadata> {
  const search = shortened(searchFrom((await searchParams).q));
  const t = await getTranslations('Search');
  const common = await getTranslations('Common');
  return {
    title: hasWords(search) ? t('pageTitle', { search }) : common('search'),
    description: t('description'),
    robots: { index: false },
  };
}

export default async function SearchPage({
  searchParams,
}: PageProps<'/pretraga'>) {
  const { q, strana, poredaj } = await searchParams;
  const search = shortened(searchFrom(q));
  const order = sortFrom(poredaj);
  const result = await find(search, pageFrom(strana), order.sort);
  const { items, total, page, lastPage } = result;
  const t = await getTranslations('Search');

  return (
    <>
      <SearchHeader search={search} />
      <Container className="pt-10 pb-16">
        {total === 0 && !hasWords(search) ? (
          <EmptyList title={t('emptyCatalog')} />
        ) : (
          <>
            <h2
              aria-live="polite"
              className="mb-5 font-extrabold text-[clamp(24px,2.6vw,32px)] leading-tight"
            >
              {await resultTitle(search, result)}
            </h2>
            {total > 1 && <SearchOrder search={search} current={order} />}
            {total > 0 ? (
              <FoundEditions editions={items} />
            ) : (
              <EmptyList title={t('nothingTitle')} text={t('nothingText')} />
            )}
          </>
        )}
        <Pager
          page={page}
          lastPage={lastPage}
          pathOf={(target) =>
            listPath('/pretraga', search, String(target), order.name)
          }
        />
      </Container>
    </>
  );
}
