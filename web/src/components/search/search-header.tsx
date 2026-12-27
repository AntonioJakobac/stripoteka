import { randomUUID } from 'node:crypto';
import Form from 'next/form';
import { useTranslations } from 'next-intl';
import { Container } from '@/components/container';
import { MAX_SEARCH_LENGTH } from '@/lib/search-query';

export function SearchHeader({ search }: { search: string }) {
  const t = useTranslations('Search');
  const common = useTranslations('Common');

  return (
    <section className="border-b border-line bg-sand">
      <Container className="flex flex-wrap items-end gap-x-12 gap-y-5 pt-10 pb-9">
        <div className="min-w-0 flex-[1_1_360px]">
          <p className="mb-1 font-extrabold">{t('catalog')}</p>
          <h1 className="font-extrabold text-[clamp(32px,4.2vw,52px)] leading-[1.08]">
            {common('search')}
          </h1>
        </div>
        <search className="min-w-0 flex-[1.4_1_420px]">
          <Form action="/pretraga">
            <label htmlFor="q" className="mb-2 block font-extrabold">
              {t('label')}
            </label>
            <div className="flex rounded-control border border-field bg-white outline-offset-2 outline-petrol focus-within:outline-3">
              <input
                // A new input each time the page is made, or it would keep text that was typed but not searched.
                key={randomUUID()}
                id="q"
                name="q"
                type="search"
                defaultValue={search}
                maxLength={MAX_SEARCH_LENGTH}
                placeholder={t('placeholder')}
                aria-describedby="q-hint"
                className="h-13 min-w-0 flex-1 px-[22px] outline-none placeholder:text-ink/70"
              />
              <button
                type="submit"
                className="cursor-pointer rounded-r-[9px] bg-petrol px-6 font-extrabold text-white transition-[filter] duration-150 hover:brightness-108 active:brightness-94 motion-reduce:transition-none"
              >
                {common('find')}
              </button>
            </div>
            <p id="q-hint" className="mt-2.5 text-[15px] font-bold">
              {t('hint')}
            </p>
          </Form>
        </search>
      </Container>
    </section>
  );
}
