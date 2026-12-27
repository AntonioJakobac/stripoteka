import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import type { ReactNode } from 'react';
import { getVisitor } from '@/lib/visitor';
import { whiteButtonClass } from './button-class';

type Props = { path: string; label: string; children: ReactNode };

/** The title of a public page, with a link next to it that only editors see. */
export async function TitleWithEdit({ path, label, children }: Props) {
  const visitor = await getVisitor();
  if (typeof visitor !== 'object' || !visitor.isEditor) {
    return children;
  }
  const t = await getTranslations('EditLink');

  return (
    <div className="flex flex-wrap items-center gap-x-5 gap-y-2.5">
      <div className="min-w-0 md:max-w-[calc(100%-7.5rem)]">{children}</div>
      <Link href={path} aria-label={label} className={whiteButtonClass}>
        {t('text')}
      </Link>
    </div>
  );
}
