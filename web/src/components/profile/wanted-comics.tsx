import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { Cover } from '@/components/cover';
import type { Profile } from '@/services/http/profiles';

export function WantedComics({ editions }: Pick<Profile, 'editions'>) {
  const common = useTranslations('Common');

  return (
    <ul className="grid grid-cols-[repeat(auto-fill,minmax(150px,1fr))] gap-x-6 gap-y-7">
      {editions.map(({ slug, title, number, seriesName, cover }) => (
        <li key={slug}>
          <Link href={`/strip/${slug}`} className="block no-underline">
            <Cover
              cover={cover}
              title={title}
              alt=""
              sizes="(min-width: 640px) 210px, 45vw"
              cropped
              frameClass="shadow-cover"
            />
            <span className="mt-4 block text-[15px] leading-snug font-extrabold text-petrol">
              {number === null
                ? seriesName
                : common('issue', { series: seriesName, number })}
            </span>
            <span className="block leading-tight font-extrabold">{title}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
