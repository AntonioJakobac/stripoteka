import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { Cover } from '@/components/cover';
import type { Edition } from '@/services/http/editions';

type Props = { editions: Edition['otherEditions'] };

export function OtherEditions({ editions }: Props) {
  const t = useTranslations('Edition');
  const common = useTranslations('Common');

  return (
    <section
      aria-labelledby="other-editions"
      className="min-w-0 flex-[1_1_270px]"
    >
      <h2
        id="other-editions"
        className="mb-5 font-extrabold text-2xl leading-tight"
      >
        {t('otherEditions')}
      </h2>
      <ul>
        {editions.map((other) => (
          <li
            key={other.slug}
            className="flex items-center gap-4 border-t border-line py-4"
          >
            <div className="w-18 flex-none">
              <Cover
                cover={other.cover}
                title={other.title}
                alt=""
                sizes="72px"
                cropped
              />
            </div>
            <div className="min-w-0">
              <Link href={`/strip/${other.slug}`} className="font-extrabold">
                {other.title}
              </Link>
              <p>
                {other.year === null
                  ? other.publisher.name
                  : common('publisherAndYear', {
                      publisher: other.publisher.name,
                      year: other.year,
                    })}
              </p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
