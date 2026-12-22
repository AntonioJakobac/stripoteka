import Link from 'next/link';
import type { Series } from '@/services/http/series';

type Props = { editions: Series['editions'] };

export function EditionList({ editions }: Props) {
  return (
    <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,330px),1fr))] gap-3">
      {editions.map(({ slug, number, title, year }) => (
        <li key={slug}>
          <Link
            href={`/strip/${slug}`}
            className="flex h-full min-h-18 items-center gap-3.5 rounded-row border border-line bg-white px-4 py-3 no-underline"
          >
            {number !== null && (
              <span className="min-w-12 flex-none text-center font-extrabold text-[26px] text-petrol">
                {number}
              </span>
            )}
            <span className="min-w-0 leading-tight">
              <span className="font-extrabold">{title}</span>
              {year !== null && (
                <span className="block text-[15px]">{year}.</span>
              )}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
