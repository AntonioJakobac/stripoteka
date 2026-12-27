'use client';

import { useTranslations } from 'next-intl';
import { useShelves } from '@/hooks/queries/use-shelves';
import type { KnownShelves } from '@/lib/known-shelves';
import { SHELVES } from '@/lib/shelves';
import type { Shelf } from '@/services/http/shelves';

const tilt: Record<Shelf, string> = {
  owned: '-rotate-7',
  read: 'rotate-5',
  wanted: '-rotate-4',
};

type Props = { editionId: number; known: KnownShelves; className: string };

export function CoverStamps({ editionId, known, className }: Props) {
  const t = useTranslations('Shelves');
  const shelves = useShelves(known)(editionId);

  return (
    <div
      aria-live="polite"
      data-testid="stamps"
      className={`pointer-events-none grid justify-items-end gap-3 ${className}`}
    >
      {SHELVES.filter((shelf) => shelves[shelf]).map((shelf) => (
        <span
          key={shelf}
          className={`border border-petrol bg-paper px-3.5 py-2.5 text-[22px] leading-none font-extrabold text-petrol outline-2 outline-offset-2 outline-petrol ${tilt[shelf]}`}
        >
          {t(shelf)}
        </span>
      ))}
    </div>
  );
}
