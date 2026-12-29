import Link from 'next/link';
import { Cover } from '@/components/cover';
import { IssueLine } from '@/components/issue-line';
import type { Profile } from '@/services/http/profiles';

export function WantedComics({ editions }: Pick<Profile, 'editions'>) {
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
            <IssueLine
              seriesName={seriesName}
              number={number}
              className="mt-4 leading-snug"
            />
            <span className="block leading-tight font-extrabold">{title}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
