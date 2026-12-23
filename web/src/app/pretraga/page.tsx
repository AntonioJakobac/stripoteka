import type { Metadata } from 'next';
import { Container } from '@/components/container';
import { EmptyList } from '@/components/empty-list';
import { Pager } from '@/components/pager';
import { FoundEditions } from '@/components/search/found-editions';
import { SearchHeader } from '@/components/search/search-header';
import { pageData } from '@/lib/page-data';
import { COMIC, countOf } from '@/lib/plural';
import {
  listPath,
  MAX_SEARCH_LENGTH,
  pageFrom,
  searchFrom,
} from '@/lib/search-query';
import { searchApi, type SearchPage as Result } from '@/services/http/search';

const find = pageData((search: string, page?: string) =>
  searchApi.find(search, page),
);

/** By letters, because slice() on the text could cut one in half. */
const shortened = (search: string) =>
  Array.from(search).slice(0, MAX_SEARCH_LENGTH).join('').trimEnd();

/** Without a letter or a digit there is nothing to look for, so the server returns the whole catalog. */
const hasWords = (search: string) =>
  /[\p{L}\p{N}]/u.test(search.normalize('NFKD'));

function resultTitle(search: string, { total, isGuess }: Result) {
  if (!hasWords(search)) {
    return `${countOf(total, COMIC)} u katalogu`;
  }
  return isGuess
    ? `Nema stripa za „${search}“. Možda tražiš nešto od ovoga:`
    : `${countOf(total, COMIC)} za „${search}“`;
}

export async function generateMetadata({
  searchParams,
}: PageProps<'/pretraga'>): Promise<Metadata> {
  const search = shortened(searchFrom((await searchParams).q));
  return {
    title: hasWords(search) ? `Pretraga: ${search}` : 'Pretraga',
    description:
      'Nađi strip po naslovu, serijalu, autoru ili izdavaču, latinicom ili ćirilicom.',
    robots: { index: false },
  };
}

export default async function SearchPage({
  searchParams,
}: PageProps<'/pretraga'>) {
  const { q, strana } = await searchParams;
  const search = shortened(searchFrom(q));
  const result = await find(search, pageFrom(strana));
  const { items, total, page, lastPage } = result;

  return (
    <>
      <SearchHeader search={search} />
      <Container className="pt-10 pb-16">
        {total === 0 && !hasWords(search) ? (
          <EmptyList title="Još nema nijednog stripa." />
        ) : (
          <>
            <h2
              aria-live="polite"
              className="mb-5 font-extrabold text-[clamp(24px,2.6vw,32px)] leading-tight"
            >
              {resultTitle(search, result)}
            </h2>
            {total > 0 ? (
              <FoundEditions editions={items} />
            ) : (
              <EmptyList
                title="Hm… ništa."
                text="Probaj kraće ime ili drugo slovo."
              />
            )}
          </>
        )}
        <Pager
          page={page}
          lastPage={lastPage}
          pathOf={(target) => listPath('/pretraga', search, String(target))}
        />
      </Container>
    </>
  );
}
