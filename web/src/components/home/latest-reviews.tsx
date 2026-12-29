import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { Burst } from '@/components/burst';
import { Container } from '@/components/container';
import { profilePath } from '@/lib/profile-path';
import type { Home } from '@/services/http/home';

const linkClass = 'text-white hover:text-white';

export function LatestReviews({ reviews }: Pick<Home, 'reviews'>) {
  const t = useTranslations('Home');
  const rating = useTranslations('Rating');

  const comicOf = ({
    seriesName,
    number,
    title,
  }: Home['reviews'][number]['edition']) =>
    number === null
      ? t('comicWithTitle', { series: seriesName, title })
      : t('comicWithNumber', { series: seriesName, number });

  return (
    <section
      aria-labelledby="latest-reviews"
      className="border-y border-line bg-petrol-dark text-white"
    >
      <Container className="pt-13 pb-15">
        <h2
          id="latest-reviews"
          className="mb-7 font-extrabold text-[clamp(26px,3vw,38px)] leading-[1.15]"
        >
          {t('reviews')}
        </h2>
        <ul className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,300px),1fr))] gap-7">
          {reviews.map(({ id, value, review, shelfName, slug, edition }) => (
            <li key={id} className="flex min-w-0 flex-col">
              <div className="flex-1 rounded-bubble border border-line bg-white px-6 py-5.5 text-lg text-ink">
                <p
                  dir="auto"
                  className="line-clamp-6 wrap-anywhere whitespace-pre-line"
                >
                  {review}
                </p>
              </div>
              <svg
                aria-hidden="true"
                viewBox="0 0 44 30"
                className="relative -mt-px ml-9.5 h-7.5 w-11"
              >
                <path
                  d="M2 0 L8 28 L40 0"
                  strokeLinejoin="round"
                  className="fill-white stroke-line"
                />
                <path d="M3 1H38" strokeWidth="5" className="stroke-white" />
              </svg>
              <div className="mt-1.5 flex items-center gap-3.5">
                <div className="w-14 flex-none">
                  <span className="sr-only">{rating('label', { value })}</span>
                  <div aria-hidden="true">
                    <Burst value={String(value)} />
                  </div>
                </div>
                <div className="min-w-0 leading-snug wrap-anywhere">
                  <Link
                    href={profilePath(slug)}
                    prefetch={false}
                    className={`font-extrabold ${linkClass}`}
                  >
                    {shelfName}
                  </Link>
                  <p>
                    {t.rich('aboutComic', {
                      comic: comicOf(edition),
                      link: (text) => (
                        <Link
                          href={`/strip/${edition.slug}`}
                          className={linkClass}
                        >
                          {text}
                        </Link>
                      ),
                    })}
                  </p>
                </div>
              </div>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}
