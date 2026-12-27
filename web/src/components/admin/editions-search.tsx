import { randomUUID } from 'node:crypto';
import Form from 'next/form';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { buttonClass } from '@/components/button-class';

type Props = { search: string; total: number };

export function EditionsSearch({ search, total }: Props) {
  const t = useTranslations('Admin');
  const common = useTranslations('Common');

  return (
    <>
      <search>
        <Form
          action="/admin"
          className="mb-5 flex flex-wrap items-end gap-x-4 gap-y-3"
        >
          <div className="min-w-0 flex-[0_1_460px]">
            <label htmlFor="q" className="mb-2 block font-extrabold">
              {t('searchLabel')}
            </label>
            <input
              // A new input each time the page is made, or it would keep text that was typed but not searched.
              key={randomUUID()}
              id="q"
              name="q"
              type="search"
              defaultValue={search}
              className="h-13 w-full rounded-control border border-field bg-white px-[22px] outline-offset-2 outline-petrol focus:outline-3"
            />
          </div>
          <button type="submit" className={`${buttonClass} min-h-13`}>
            {common('find')}
          </button>
        </Form>
      </search>
      <div className="mb-2 flex min-h-11 flex-wrap items-center gap-x-5 gap-y-1 font-extrabold">
        <p>
          {search
            ? common('comicsFound', { count: total, search })
            : common('comicCount', { count: total })}
        </p>
        {search && (
          <Link href="/admin" className="leading-11 underline-offset-4">
            {t('showAll')}
          </Link>
        )}
      </div>
    </>
  );
}
