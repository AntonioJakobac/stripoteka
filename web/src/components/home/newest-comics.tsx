import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { Container } from '@/components/container';
import { Cover } from '@/components/cover';
import { IssueLine } from '@/components/issue-line';
import type { Home } from '@/services/http/home';

export function NewestComics({ newest }: Pick<Home, 'newest'>) {
  const t = useTranslations('Home');

  return (
    <section aria-labelledby="newest">
      <Container className="pt-13">
        <div className="mb-6 flex flex-wrap items-baseline gap-x-5 gap-y-1">
          <h2
            id="newest"
            className="font-extrabold text-[clamp(26px,3vw,38px)] leading-[1.15]"
          >
            {t('newest')}
          </h2>
          <p className="text-lg">{t('newestText')}</p>
        </div>
        <div className="overflow-x-auto pb-3 [scrollbar-width:thin]">
          <div className="relative w-max min-w-full px-3">
            {/* The shelf under the covers, whose height follows from their width. */}
            <div
              aria-hidden="true"
              className="absolute inset-x-0 top-[calc(130px*7/5)] h-5 bg-walnut sm:top-[calc(186px*7/5)]"
            />
            <ul className="flex gap-6.5">
              {newest.map(
                ({ slug, title, number, seriesName, publisherName, cover }) => (
                  <li key={slug} className="w-[130px] flex-none sm:w-[186px]">
                    <Link
                      href={`/strip/${slug}`}
                      className="block no-underline"
                    >
                      <Cover
                        cover={cover}
                        title={title}
                        alt=""
                        sizes="(min-width: 640px) 186px, 130px"
                        cropped
                      />
                      <IssueLine
                        seriesName={seriesName}
                        number={number}
                        className="mt-8 leading-snug"
                      />
                      <span className="block text-lg leading-tight font-extrabold">
                        {title}
                      </span>
                      <span className="block text-[15px]">{publisherName}</span>
                    </Link>
                  </li>
                ),
              )}
            </ul>
          </div>
        </div>
      </Container>
    </section>
  );
}
