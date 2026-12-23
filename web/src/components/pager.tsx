import Link from 'next/link';
import { whiteButtonClass } from '@/components/button-class';

type Props = {
  page: number;
  lastPage: number;
  pathOf: (page: number) => string;
};

export function Pager({ page, lastPage, pathOf }: Props) {
  if (lastPage <= 1) {
    return null;
  }

  const button = (text: string, target: number) =>
    target >= 1 && target <= lastPage ? (
      <Link href={pathOf(target)} className={whiteButtonClass}>
        {text}
      </Link>
    ) : (
      <button type="button" disabled className={whiteButtonClass}>
        {text}
      </button>
    );

  return (
    <nav
      aria-label="Strane spiska"
      className="mt-7 flex flex-wrap items-center justify-center gap-3"
    >
      {button('Prethodna', page - 1)}
      <span className="font-extrabold">
        Strana {page} od {lastPage}
      </span>
      {button('Sledeća', page + 1)}
    </nav>
  );
}
