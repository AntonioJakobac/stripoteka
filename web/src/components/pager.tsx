import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { whiteButtonClass } from '@/components/button-class';

type Props = {
  page: number;
  lastPage: number;
  pathOf: (page: number) => string;
};

export function Pager({ page, lastPage, pathOf }: Props) {
  const t = useTranslations('Pager');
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
      aria-label={t('label')}
      className="mt-7 flex flex-wrap items-center justify-center gap-3"
    >
      {button(t('previous'), page - 1)}
      <span className="font-extrabold">
        {t('position', { page, lastPage })}
      </span>
      {button(t('next'), page + 1)}
    </nav>
  );
}
